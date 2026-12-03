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
    // Find the currently visible fullscreen <video> on user-page.html
    const videos = Array.from(document.querySelectorAll("video"));
    const activeVid = videos.find((v) => v.offsetParent !== null && (v.currentSrc || v.src));
    if (!activeVid) return;

    const videoUrl = activeVid.currentSrc || activeVid.src;

    // Walk up to the fullscreen overlay container holding both <video> and the heart icon
    let container = activeVid.parentElement;
    let heartSvg = null;
    for (let i = 0; i < 6 && container && container !== document.body; i++) {
        heartSvg = container.querySelector("svg");
        if (heartSvg) break;
        container = container.parentElement;
    }
    if (!heartSvg) return;

    const clickTarget = heartSvg.closest("button, div[role='button'], span") || heartSvg.parentElement;
    if (!clickTarget) return;

    // Avoid re-fetching if already synced to this exact video URL
    if (clickTarget.dataset.syncedUrl === videoUrl) return;
    clickTarget.dataset.syncedUrl = videoUrl;

    const countEl = clickTarget.querySelector("span, div, p")
        || clickTarget.nextElementSibling
        || clickTarget.parentElement?.querySelector("span");

    styleHeart(heartSvg, false);
    clickTarget.style.cursor = "pointer";

    // Match the exact video in Supabase by video_url
    const { data: videoRow } = await supabaseClient
        .from("videos")
        .select("id")
        .eq("video_url", videoUrl)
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
            styleHeart(heartSvg, true);
        }
    }

    clickTarget.onclick = async (e) => {
        e.stopPropagation();
        if (!user) {
            alert("Please sign in with Google first to like creations.");
            return;
        }
        if (isLiked) {
            isLiked = false;
            count = Math.max(0, count - 1);
            styleHeart(heartSvg, false);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isLiked = true;
            count += 1;
            styleHeart(heartSvg, true);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    };
}

setInterval(syncUserPageModalLike, 300);