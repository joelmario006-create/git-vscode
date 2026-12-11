function isIPadTouch() {
    return /iPad|Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
}

if (isIPadTouch()) {
    // 1. Smooth vertical snap-scrolling & hide Safari's native video skip-back/scrubber controls
    const style = document.createElement("style");
    style.id = "retuIPadScrollOnlyStyle";
    style.textContent = `
        html, body, .scroll-container {
            touch-action: pan-y !important;
            -webkit-overflow-scrolling: touch !important;
            scroll-snap-type: y mandatory !important;
            overscroll-behavior-y: contain !important;
        }
        .video-slide {
            scroll-snap-align: start !important;
            scroll-snap-stop: always !important;
            touch-action: pan-y !important;
        }
        .video-slide video::-webkit-media-controls,
        .video-slide video::-webkit-media-controls-panel,
        .video-slide video::-webkit-media-controls-start-playback-button {
            display: none !important;
            -webkit-appearance: none !important;
            opacity: 0 !important;
            pointer-events: none !important;
        }
    `;
    document.head.appendChild(style);

    // 2. Strip native `controls` attribute so swiping & tapping never pop up skip-back/scrubber bars
    const cleanIPadVideos = () => {
        document.querySelectorAll(".video-slide video").forEach((vid) => {
            if (vid.hasAttribute("controls")) {
                vid.removeAttribute("controls");
            }
            vid.setAttribute("playsinline", "");
            vid.setAttribute("webkit-playsinline", "");
            vid.style.touchAction = "pan-y";
        });
    };

    cleanIPadVideos();
    setInterval(cleanIPadVideos, 400);

    // 3. Clean single-tap play/pause toggle without browser skip-back icons
    document.addEventListener("click", (e) => {
        if (e.target.closest("button, a, input, .mobile-action-stack, .ipad-fs-btn")) return;
        const slide = e.target.closest(".video-slide");
        const vid = slide?.querySelector("video");
        if (!vid) return;

        if (vid.paused) {
            vid.play().catch(() => {});
        } else {
            vid.pause();
        }
    });
}