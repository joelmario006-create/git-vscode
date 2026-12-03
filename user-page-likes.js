import { supabaseClient } from "./script.js";

function styleHeart(svg, isLiked) {
    if (!svg) return;
    if (isLiked) {
        svg.setAttribute("fill", "#ffffff");
        svg.setAttribute("stroke", "#ffffff");
    } else {
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "#9ca3af");
    }
}

async function syncUserPageModalLike() {
    const modal = document.querySelector("#videoPlayerModal, .video-modal, [id*='Modal']");
    if (!modal || getComputedStyle(modal).display === "none") return;

    const vidEl = modal.querySelector("video");
    const likeBtn = modal.querySelector("button svg path[d*='20.84']")?.closest("button")
        || modal.querySelector(".like-btn, .modal-like-btn");
    if (!vidEl || !vidEl.src || !likeBtn) return;

    // Re-sync whenever the opened video URL changes
    if (likeBtn.dataset.syncedSrc === vidEl.src) return;
    likeBtn.dataset.syncedSrc = vidEl.src;

    const svg = likeBtn.querySelector("svg");
    const countEl = likeBtn.querySelector("span") || likeBtn.nextElementSibling;
    styleHeart(svg, false);

    // Look up the exact video row by video_url so it shares 100% of likes with feed.html
    const { data: videoRow } = await supabaseClient
        .from("videos")
        .select("id")
        .eq("video_url", vidEl.src)
        .maybeSingle();

    if (!videoRow?.id) return;
    const videoId = videoRow.id;

    const { data: { session } } = await supabaseClient.auth.getSession();
    const user = session?.user || null;

    let count = 0;
    let isLiked = false;

    const { count: initialCount } = await supabaseClient
        .from("likes")
        .select("*", { count: "exact", head: true })
        .eq("video_id", videoId);

    count = initialCount || 0;
    if (countEl) countEl.textContent = count;

    if (user) {
        const { data: existing } = await supabaseClient
            .from("likes")
            .select("id")
            .eq("user_id", user.id)
            .eq("video_id", videoId)
            .maybeSingle();

        if (existing) {
            isLiked = true;
            styleHeart(svg, true);
        }
    }

    likeBtn.onclick = async (e) => {
        e.stopPropagation();
        if (!user) {
            alert("Please sign in with Google first to like creations.");
            return;
        }
        if (isLiked) {
            isLiked = false;
            count = Math.max(0, count - 1);
            styleHeart(svg, false);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isLiked = true;
            count += 1;
            styleHeart(svg, true);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    };
}

setInterval(syncUserPageModalLike, 300);