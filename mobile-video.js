let userInteracted = false;

function prepareMobileVideo(videoEl) {
    if (!videoEl || videoEl.id === "modalVideoPlayer" || videoEl.dataset.mobileReady) return;
    videoEl.dataset.mobileReady = "true";

    // Required attributes for iPad Safari & Android Chrome inline autoplay
    videoEl.setAttribute("playsinline", "");
    videoEl.setAttribute("webkit-playsinline", "");
    videoEl.playsInline = true;
    videoEl.preload = "metadata";
    videoEl.loop = true;

    if (!userInteracted) {
        videoEl.muted = true;
        videoEl.setAttribute("muted", "");
    }

    mobileObserver.observe(videoEl);
}

const mobileObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        const vid = entry.target;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            if (!userInteracted) {
                vid.muted = true;
                vid.setAttribute("muted", "");
            } else {
                vid.muted = false;
                vid.removeAttribute("muted");
                vid.volume = 1.0;
            }
            vid.play().catch(() => {
                vid.muted = true;
                vid.play().catch(() => {});
            });
        } else {
            vid.pause();
        }
    });
}, { threshold: [0.6] });

// Unlock audio & play active video on first touch/tap on iPad or Android
["touchstart", "pointerdown", "click"].forEach((evt) => {
    document.addEventListener(evt, (e) => {
        if (e.target.closest("button, a, input")) return;
        userInteracted = true;
        document.querySelectorAll("video:not(#modalVideoPlayer)").forEach((vid) => {
            const rect = vid.getBoundingClientRect();
            const isVisible = rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.3;
            if (isVisible) {
                vid.muted = false;
                vid.removeAttribute("muted");
                vid.volume = 1.0;
                if (vid.paused) vid.play().catch(() => {});
            }
        });
    }, { capture: true, passive: true });
});

function scanForMobileVideos() {
    document.querySelectorAll("video").forEach(prepareMobileVideo);
}

scanForMobileVideos();
new MutationObserver(scanForMobileVideos).observe(document.body, { childList: true, subtree: true });