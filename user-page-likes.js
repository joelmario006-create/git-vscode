import { supabaseClient } from "./script.js";

function styleHeartElement(heartEl, isLiked) {
    if (!heartEl) return;
    const svg = heartEl.tagName?.toLowerCase() === "svg"
        ? heartEl
        : heartEl.querySelector("svg");

    if (svg) {
        svg.style.display = "block";
        svg.style.width = "26px";
        svg.style.height = "26px";
        svg.setAttribute("fill", isLiked ? "#ffffff" : "none");
        svg.setAttribute("stroke", isLiked ? "#ffffff" : "#9ca3af");
        svg.querySelectorAll("path").forEach((p) => {
            p.setAttribute("fill", isLiked ? "#ffffff" : "none");
            p.setAttribute("stroke", isLiked ? "#ffffff" : "#9ca3af");
        });
    } else {
        heartEl.textContent = isLiked ? "♥" : "♡";
        heartEl.style.color = isLiked ? "#ffffff" : "#9ca3af";
    }
}

async function syncProfileVideoModalLike() {
    const modal = document.getElementById("profileVideoModal");
    const vidEl = document.getElementById("modalVideoPlayer");
    if (!modal || !vidEl || getComputedStyle(modal).display === "none") return;

    const videoUrl = vidEl.currentSrc || vidEl.src;
    if (!videoUrl) return;

    // Locate the heart button/container inside #profileVideoModal (holds '♡'/'♥' or an SVG + numeric count)
    const candidates = Array.from(modal.querySelectorAll("button, div, span"));
    const heartContainer = candidates.find((el) => {
        if (el.id === "profileVideoModal") return false;
        const txt = (el.innerText || "").trim();
        const hasHeart = txt.includes("♡") || txt.includes("♥") || el.querySelector("svg");
        const hasNumber = /\b\d+\b/.test(txt);
        return hasHeart && hasNumber && el.children.length <= 3;
    });

    if (!heartContainer) return;
    if (heartContainer.dataset.syncedUrl === videoUrl) return;
    heartContainer.dataset.syncedUrl = videoUrl;

    heartContainer.style.cursor = "pointer";

    // Find the heart icon element and the numeric count element inside heartContainer
    const heartIconEl = heartContainer.querySelector("svg")
        || Array.from(heartContainer.querySelectorAll("*")).find((el) => ["♡", "♥"].includes(el.textContent.trim()))
        || heartContainer;

    const countEl = Array.from(heartContainer.querySelectorAll("*")).find((el) => /^\d+$/.test(el.textContent.trim()));

    styleHeartElement(heartIconEl, false);

    // Match exact video row in Supabase by video_url (so it shares 100% of likes with feed.html)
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
            styleHeartElement(heartIconEl, true);
        }
    }

    heartContainer.onclick = async (e) => {
        e.stopPropagation();
        if (!user) {
            alert("Please sign in with Google first to like creations.");
            return;
        }
        if (isLiked) {
            isLiked = false;
            count = Math.max(0, count - 1);
            styleHeartElement(heartIconEl, false);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isLiked = true;
            count += 1;
            styleHeartElement(heartIconEl, true);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    };
}

setInterval(syncProfileVideoModalLike, 250);