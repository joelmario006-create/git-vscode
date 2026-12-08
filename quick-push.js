import { supabaseClient } from "./script.js";

function isQuickPushActive(video) {
    if (!video?.quick_push_target_views || !video?.quick_push_expires_at) return false;
    const currentViews = Number(video.views) || 0;
    const targetViews = Number(video.quick_push_target_views) || 0;
    const expiresMs = new Date(video.quick_push_expires_at).getTime();

    // Active ONLY while real views haven't hit target yet AND within the 2-hour window
    return currentViews < targetViews && Date.now() < expiresMs;
}

async function applyQuickPushOrdering() {
    const container = document.querySelector(".scroll-container");
    if (!container || container.dataset.quickPushApplied === "true") return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length < 2) return;

    container.dataset.quickPushApplied = "true";

    const { data: videos } = await supabaseClient
        .from("videos")
        .select("id, video_url, views, quick_push_target_views, quick_push_expires_at");

    if (!videos || videos.length === 0) return;

    const activeUrls = new Set();
    const expiredIds = [];

    videos.forEach((v) => {
        if (isQuickPushActive(v)) {
            activeUrls.add(v.video_url);
        } else if (v.quick_push_target_views !== null || v.quick_push_expires_at !== null) {
            // Target views reached OR 2 hours expired -> reset so it sits back in remaining videos
            expiredIds.push(v.id);
        }
    });

    if (expiredIds.length > 0) {
        supabaseClient
            .from("videos")
            .update({ quick_push_target_views: null, quick_push_expires_at: null })
            .in("id", expiredIds)
            .then(() => {});
    }

    if (activeUrls.size === 0) return;

    const quickPushSlides = [];
    const otherSlides = [];

    slides.forEach((slide) => {
        const vid = slide.querySelector("video");
        const url = vid?.getAttribute("src") || vid?.currentSrc || "";
        if (activeUrls.has(url)) {
            quickPushSlides.push(slide);
        } else {
            otherSlides.push(slide);
        }
    });

    if (quickPushSlides.length === 0) return;

    // Place active Quick Push videos at the very top so real visitors watch them naturally
    const reordered = [...quickPushSlides, ...otherSlides];
    reordered.forEach((slide) => container.appendChild(slide));
    container.scrollTop = 0;

    const firstVideo = reordered[0]?.querySelector("video");
    if (firstVideo) firstVideo.play().catch(() => {});
}

// Runs right after pushvideo.js (850ms) so active Quick Push clips sit on top until target is reached
setTimeout(applyQuickPushOrdering, 850);