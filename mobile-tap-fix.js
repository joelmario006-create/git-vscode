import { supabaseClient } from "./script.js";

function updateHeartVisual(btn, liked, count) {
    const svg = btn.querySelector("svg");
    const path = btn.querySelector("path");
    const countEl = btn.querySelector(".like-count");
    const fill = liked ? "#ffffff" : "none";

    btn.dataset.liked = liked ? "true" : "false";
    if (svg) { svg.setAttribute("fill", fill); svg.style.fill = fill; }
    if (path) { path.setAttribute("fill", fill); path.style.fill = fill; }
    if (countEl && typeof count === "number") countEl.textContent = String(count);
}

async function syncAllMobileLikeCounts() {
    const buttons = document.querySelectorAll(".mobile-action-stack .feed-like-btn");
    if (buttons.length === 0) return;

    const { data: { session } } = await supabaseClient.auth.getSession();
    const user = session?.user || null;

    const { data: videos } = await supabaseClient.from("videos").select("id, video_url");
    const urlToId = new Map((videos || []).map((v) => [v.video_url, v.id]));

    for (const btn of buttons) {
        if (btn.dataset.synced === "true" || btn.dataset.busy === "true") continue;

        const slide = btn.closest(".video-slide");
        const vidEl = slide?.querySelector("video");
        const videoUrl = btn.dataset.videoUrl || vidEl?.getAttribute("src") || vidEl?.currentSrc;
        const videoId = btn.dataset.videoId || urlToId.get(videoUrl) || "";
        if (!videoId) continue;

        btn.dataset.videoId = videoId;
        btn.dataset.synced = "true";

        const { count } = await supabaseClient
            .from("likes")
            .select("*", { count: "exact", head: true })
            .eq("video_id", videoId);

        let liked = false;
        if (user) {
            const { data: existing } = await supabaseClient
                .from("likes")
                .select("id")
                .eq("user_id", user.id)
                .eq("video_id", videoId)
                .maybeSingle();
            liked = Boolean(existing);
        }

        updateHeartVisual(btn, liked, count || 0);
    }
}

setInterval(() => {
    document.querySelectorAll(".mobile-action-stack").forEach((stack) => {
        stack.style.zIndex = "9999";
        stack.style.pointerEvents = "auto";
        stack.style.touchAction = "manipulation";
    });
    syncAllMobileLikeCounts();
}, 500);

document.addEventListener("pointerup", async (e) => {
    const likeBtn = e.target.closest(".mobile-action-stack .feed-like-btn");
    if (!likeBtn) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    if (likeBtn.dataset.busy === "true") return;

    const { data: { session } } = await supabaseClient.auth.getSession();
    const user = session?.user;
    if (!user) {
        alert("Please sign in with Google first to like videos.");
        return;
    }

    const slide = likeBtn.closest(".video-slide");
    const vidEl = slide?.querySelector("video");
    const videoUrl = likeBtn.dataset.videoUrl || vidEl?.getAttribute("src") || vidEl?.currentSrc;
    let videoId = likeBtn.dataset.videoId;

    if (!videoId && videoUrl) {
        const { data: v } = await supabaseClient.from("videos").select("id").eq("video_url", videoUrl).maybeSingle();
        if (v?.id) {
            videoId = v.id;
            likeBtn.dataset.videoId = videoId;
        }
    }
    if (!videoId) return;

    likeBtn.dataset.busy = "true";
    try {
        const currentlyLiked = likeBtn.dataset.liked === "true";
        const countEl = likeBtn.querySelector(".like-count");
        const currentCount = parseInt(countEl?.textContent || "0", 10) || 0;

        if (currentlyLiked) {
            updateHeartVisual(likeBtn, false, Math.max(0, currentCount - 1));
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            updateHeartVisual(likeBtn, true, currentCount + 1);
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    } finally {
        likeBtn.dataset.busy = "false";
    }
}, true);