let isIpadFullScreen = false;

function applyFullScreenModeState() {
    const w = window.innerWidth;
    if (w < 740 || w > 1180) return;

    const rightRail = document.querySelector("header, nav, .top-bar, .header-actions");

    document.querySelectorAll(".video-slide").forEach((slide) => {
        const card = slide.firstElementChild;
        const vid = slide.querySelector("video");

        if (card) {
            if (isIpadFullScreen) {
                card.style.setProperty("width", "100vw", "important");
                card.style.setProperty("max-width", "100vw", "important");
                card.style.setProperty("min-width", "100vw", "important");
                card.style.setProperty("border-radius", "0", "important");
            } else {
                card.style.removeProperty("width");
                card.style.removeProperty("max-width");
                card.style.removeProperty("min-width");
                card.style.removeProperty("border-radius");
            }
        }

        if (vid) {
            if (isIpadFullScreen) {
                vid.style.setProperty("border-radius", "0", "important");
            } else {
                vid.style.removeProperty("border-radius");
            }
        }

        // Hide username, Follow button, and bio/caption in Full Screen so ONLY video + Like + Save + toggle remain
        if (card) {
            Array.from(card.children).forEach((child) => {
                if (
                    child.tagName === "VIDEO" ||
                    child.classList.contains("mobile-action-stack") ||
                    child.classList.contains("retu-ipad-fullscreen-btn") ||
                    child.classList.contains("retu-feed-pill-wrap") ||
                    child.classList.contains("retu-feed-scrubber-wrap")
                ) {
                    return;
                }
                child.style.setProperty("display", isIpadFullScreen ? "none" : "", "important");
            });
        }

        // Inside .mobile-action-stack, keep ONLY Like and Save visible (hide ••• menu)
        const dotsWrap = slide.querySelector(".feed-more-dots-btn")?.parentElement;
        if (dotsWrap) {
            dotsWrap.style.setProperty("display", isIpadFullScreen ? "none" : "flex", "important");
        }
    });

    // Hide the dark-blue right rail & 4 vertical icons completely in Full Screen
    if (rightRail) {
        rightRail.style.setProperty("display", isIpadFullScreen ? "none" : "flex", "important");
    }

    document.querySelectorAll(".retu-ipad-fs-label").forEach((lbl) => {
        lbl.textContent = isIpadFullScreen ? "Exit Full" : "Full Screen";
    });
}

function attachIpadFullScreenButtons() {
    const w = window.innerWidth;
    if (w < 740 || w > 1180) return;

    document.querySelectorAll(".video-slide").forEach((slide) => {
        const card = slide.firstElementChild;
        if (!card || card.querySelector(".retu-ipad-fullscreen-btn")) return;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "retu-ipad-fullscreen-btn";
        btn.title = "Watch Full Screen";

        // Mid-right edge, safely spaced well above Like and Save
        btn.style.cssText = [
            "position: absolute",
            "right: 14px",
            "top: 44%",
            "transform: translateY(-50%)",
            "background: rgba(4, 16, 43, 0.72)",
            "border: 1px solid rgba(255, 255, 255, 0.25)",
            "color: #ffffff",
            "border-radius: 12px",
            "padding: 8px 9px",
            "display: flex",
            "flex-direction: column",
            "align-items: center",
            "gap: 4px",
            "cursor: pointer",
            "z-index: 45",
            "touch-action: manipulation",
            "box-shadow: 0 6px 18px rgba(0, 0, 0, 0.7)"
        ].join(";");

        btn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none;">
                <polyline points="15 3 21 3 21 9"></polyline>
                <polyline points="9 21 3 21 3 15"></polyline>
                <line x1="21" y1="3" x2="14" y2="10"></line>
                <line x1="3" y1="21" x2="10" y2="14"></line>
            </svg>
            <span class="retu-ipad-fs-label" style="font-size: 10px; font-weight: 700; line-height: 1.1; pointer-events: none;">${isIpadFullScreen ? "Exit Full" : "Full Screen"}</span>
        `;

        ["touchstart", "touchend", "pointerdown", "pointerup"].forEach((evt) => {
            btn.addEventListener(evt, (e) => e.stopPropagation(), { passive: true });
        });

        btn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            isIpadFullScreen = !isIpadFullScreen;
            applyFullScreenModeState();

            if (isIpadFullScreen && document.documentElement.requestFullscreen && !document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
            } else if (!isIpadFullScreen && document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            }
        });

        card.appendChild(btn);
    });
}

setInterval(() => {
    attachIpadFullScreenButtons();
    if (isIpadFullScreen) applyFullScreenModeState();
}, 250);