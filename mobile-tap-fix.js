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

// Keep action stack above video touch overlays
setInterval(() => {
    document.querySelectorAll(".mobile-action-stack").forEach((stack) => {
        stack.style.zIndex = "9999";
        stack.style.pointerEvents = "auto";
        stack.style.touchAction = "manipulation";
    });
}, 400);

// Capture-phase touch/click handler that fires BEFORE any video pause/audio listener
document.addEventListener("pointerup", async (e) => {
    const stack = e.target.closest(".mobile-action-stack");
    if (!stack) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    // 1. Three Horizontal Dots (•••)
    const dotsBtn = e.target.closest(".feed-more-dots-btn");
    if (dotsBtn) {
        const menu = dotsBtn.parentElement?.querySelector(".feed-more-menu");
        if (menu) {
            const isOpen = menu.style.display === "block";
            document.querySelectorAll(".feed-more-menu").forEach((m) => { m.style.display = "none"; });
            menu.style.display = isOpen ? "none" : "block";
        }
        return;
    }

    // 2. Report Button
    const reportBtn = e.target.closest(".feed-report-btn");
    if (reportBtn) {
        const label = reportBtn.querySelector(".report-label");
        if (label) label.textContent = "Reported";
        reportBtn.disabled = true;
        setTimeout(() => {
            const menu = reportBtn.closest(".feed-more-menu");
            if (menu) menu.style.display = "none";
        }, 450);
        return;
    }

    // 3. Like Button
    const likeBtn = e.target.closest(".feed-like-btn");
    if (likeBtn) {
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
        return;
    }

    // 4. Save Button
    const saveBtn = e.target.closest(".feed-save-btn");
    if (saveBtn) {
        const label = saveBtn.querySelector(".save-label");
        const slide = saveBtn.closest(".video-slide");
        const vidEl = slide?.querySelector("video");
        const videoUrl = saveBtn.dataset.videoUrl || vidEl?.getAttribute("src") || vidEl?.currentSrc;
        if (label) label.textContent = "Saving...";

        try {
            if (videoUrl) {
                const res = await fetch(videoUrl);
                const blob = await res.blob();
                const blobUrl = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = blobUrl;
                a.download = `retu-${Date.now()}.mp4`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(blobUrl);
            }
            if (label) label.textContent = "Saved";
        } catch {
            if (videoUrl) window.open(videoUrl, "_blank");
            if (label) label.textContent = "Saved";
        }
    }
}, true);