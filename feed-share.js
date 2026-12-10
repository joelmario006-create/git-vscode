const SHARE_ICON_SVG = `
<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;filter:drop-shadow(0 2px 5px rgba(0,0,0,0.8));">
    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path>
    <polyline points="16 6 12 2 8 6"></polyline>
    <line x1="12" y1="2" x2="12" y2="15"></line>
</svg>
`;

function showShareToast(msg) {
    let toast = document.getElementById("retuShareToast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "retuShareToast";
        toast.style.cssText = [
            "position: fixed",
            "bottom: 95px",
            "left: 50%",
            "transform: translateX(-50%)",
            "background: rgba(4, 16, 43, 0.95)",
            "border: 1px solid rgba(255, 255, 255, 0.25)",
            "color: #ffffff",
            "font-family: Arial, sans-serif",
            "font-size: 12px",
            "font-weight: 700",
            "padding: 8px 16px",
            "border-radius: 999px",
            "z-index: 10030",
            "box-shadow: 0 8px 24px rgba(0,0,0,0.8)",
            "pointer-events: none",
            "transition: opacity 0.2s ease"
        ].join(";");
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.opacity = "1";
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
        toast.style.opacity = "0";
    }, 2200);
}

function convertSaveButtonsToShare() {
    const candidates = document.querySelectorAll(".feed-save-btn, .mobile-action-stack > div, .mobile-action-stack > button, button");

    candidates.forEach((el) => {
        if (el.dataset.retuShareReady === "true") return;

        const text = (el.textContent || "").trim();
        const isSaveContainer =
            el.classList.contains("feed-save-btn") ||
            ((text === "Save" || text === "Saved") && el.querySelector("svg"));

        if (!isSaveContainer) return;

        // Clone node to wipe out all old Save download event listeners completely
        const cleanShareEl = el.cloneNode(false);
        cleanShareEl.dataset.retuShareReady = "true";
        cleanShareEl.title = "Share";
        cleanShareEl.setAttribute("aria-label", "Share video");
        cleanShareEl.style.cursor = "pointer";
        cleanShareEl.style.display = "flex";
        cleanShareEl.style.flexDirection = "column";
        cleanShareEl.style.alignItems = "center";
        cleanShareEl.style.gap = "4px";
        cleanShareEl.innerHTML = `${SHARE_ICON_SVG}<span class="save-label" style="font-size:11px;font-weight:700;color:#ffffff;text-shadow:0 1px 4px rgba(0,0,0,0.9);pointer-events:none;">Share</span>`;

        el.replaceWith(cleanShareEl);

        cleanShareEl.addEventListener("click", async (e) => {
            e.preventDefault();
            e.stopPropagation();

            const slide = cleanShareEl.closest(".video-slide");
            const vid = slide?.querySelector("video");
            const videoId = vid?.dataset.videoId || "";
            const creator = slide?.querySelector("a[href*='user-page']")?.textContent?.trim() || "Retu Creator";

            const shareUrl = new URL(window.location.origin + "/feed.html");
            if (videoId) shareUrl.searchParams.set("v", videoId);
            const finalUrl = shareUrl.toString();

            if (navigator.share) {
                try {
                    await navigator.share({
                        title: `${creator} on Retu`,
                        text: `Watch ${creator}'s creation on Retu`,
                        url: finalUrl
                    });
                    return;
                } catch {
                    return;
                }
            }

            try {
                await navigator.clipboard.writeText(finalUrl);
                showShareToast("Link copied to send to friends!");
            } catch {
                showShareToast("Copy link: " + finalUrl);
            }
        });
    });
}

setInterval(convertSaveButtonsToShare, 250);