function applyMobileViewportAndVideoFix() {
    // 1. Ensure proper mobile viewport scaling
    let viewport = document.querySelector('meta[name="viewport"]');
    if (!viewport) {
        viewport = document.createElement("meta");
        viewport.name = "viewport";
        document.head.appendChild(viewport);
    }
    viewport.content = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no";

    // 2. Prevent horizontal overflow from pushing top bar icons off-screen on Android/iOS
    document.documentElement.style.overflowX = "hidden";
    document.body.style.overflowX = "hidden";
    document.body.style.maxWidth = "100vw";
    document.body.style.margin = "0";

    // 3. Make every feed video play inline & fill mobile screens cleanly
    document.querySelectorAll("video").forEach((vid) => {
        if (!vid.hasAttribute("playsinline")) vid.setAttribute("playsinline", "");
        if (!vid.hasAttribute("webkit-playsinline")) vid.setAttribute("webkit-playsinline", "");
        if (!vid.getAttribute("preload")) vid.setAttribute("preload", "metadata");
        if (vid.id !== "modalVideoPlayer") {
            vid.muted = true;
            vid.play().catch(() => {});
        }
    });
}

applyMobileViewportAndVideoFix();
setInterval(applyMobileViewportAndVideoFix, 500);