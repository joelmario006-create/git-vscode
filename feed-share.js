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
    document.querySelectorAll(".feed-save-btn, button").forEach((btn) => {
        if (btn.dataset.retuShareReady === "true") return;

        const text = (btn.textContent || "").trim();
        const isSaveBtn = btn.classList.contains("feed-save-btn") || text === "Save" || text === "Saved";
        if (!isSaveBtn) return;

        btn.dataset.retuShareReady = "true";
        btn.title = "Share";
        btn.setAttribute("aria-label", "Share video");

        // Replace icon & "Save" label with crisp Share icon & "Share" label
        const labelSpan = btn.querySelector(".save-label, span");
        const svgEl = btn.querySelector("svg");

        if (svgEl && labelSpan) {
            svgEl.outerHTML = SHARE_ICON_SVG;
            labelSpan.textContent = "Share";
        } else {
            btn.innerHTML = `${SHARE_ICON_SVG}<span class="save-label" style="font-size:11px;font-weight:700;color:#ffffff;text-shadow:0 1px 4px rgba(0,0,0,0.9);">Share</span>`;
        }

        // Intercept click/tap in capture phase so old Save download logic never fires
        const handleShareTap = async (e) => {
            e.preventDefault();
            e.stopImmediatePropagation();

            const slide = btn.closest(".video-slide");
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
                    // User cancelled share sheet — do nothing
                    return;
                }
            }

            // Desktop / fallback: copy clean link to clipboard
            try {
                await navigator.clipboard.writeText(finalUrl);
                showShareToast("Link copied to share!");
            } catch {
                showShareToast("Copy link: " + finalUrl);
            }
        };

        btn.addEventListener("pointerup", handleShareTap, true);
        btn.addEventListener("click", handleShareTap, true);
    });
}

setInterval(convertSaveButtonsToShare, 300);