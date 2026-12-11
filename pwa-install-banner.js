// Hide banner if user already installed Retu and opened it from their Home Screen
const isAlreadyInstalled =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

if (!isAlreadyInstalled && !sessionStorage.getItem("retuInstallDismissed")) {
    let deferredPrompt = null;

    const showInstallBanner = (isManualFallback = false) => {
        if (document.getElementById("retuInstallBanner")) return;

        const banner = document.createElement("div");
        banner.id = "retuInstallBanner";
        banner.style.cssText = [
            "position: fixed",
            "bottom: 18px",
            "left: 50%",
            "transform: translateX(-50%)",
            "width: calc(100% - 28px)",
            "max-width: 400px",
            "background: rgba(4, 16, 43, 0.96)",
            "border: 1px solid rgba(255, 255, 255, 0.22)",
            "border-radius: 16px",
            "padding: 12px 14px",
            "display: flex",
            "align-items: center",
            "justify-content: space-between",
            "gap: 10px",
            "box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65)",
            "z-index: 2147483000",
            "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif",
            "color: #ffffff"
        ].join(";");

        banner.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: #1d4ed8; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 18px; flex-shrink: 0;">
                    R
                </div>
                <div style="min-width: 0; text-align: left;">
                    <div style="font-size: 14px; font-weight: 700; color: #ffffff;">Install Retu App</div>
                    <div style="font-size: 12px; color: rgba(255,255,255,0.75); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                        Full-screen mode on your Home Screen
                    </div>
                </div>
            </div>
            <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                <button id="retuDoInstallBtn" type="button" style="background: #2563eb; color: #ffffff; border: none; border-radius: 999px; padding: 8px 14px; font-size: 13px; font-weight: 700; cursor: pointer;">
                    Install
                </button>
                <button id="retuCloseInstallBtn" type="button" aria-label="Close" style="background: transparent; color: rgba(255,255,255,0.7); border: none; font-size: 18px; padding: 4px 6px; cursor: pointer;">
                    ✕
                </button>
            </div>
        `;

        document.body.appendChild(banner);

        document.getElementById("retuCloseInstallBtn").addEventListener("click", () => {
            sessionStorage.setItem("retuInstallDismissed", "1");
            banner.remove();
        });

        document.getElementById("retuDoInstallBtn").addEventListener("click", async () => {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                deferredPrompt = null;
                if (outcome === "accepted") {
                    banner.remove();
                }
            } else if (isManualFallback) {
                alert("To install Retu full-screen:\n\n• Samsung Internet: Tap the menu (≡) at the bottom right -> 'Add page to' -> 'Home screen'.\n• Chrome: Tap the 3 dots (⋮) at the top right -> 'Add to Home screen' -> 'Install'.");
            }
        });
    };

    // Chrome / Edge / Android native 1-tap install event
    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredPrompt = e;
        showInstallBanner(false);
    });

    // Fallback for Samsung Internet / browsers that use manual Add to Home Screen
    setTimeout(() => {
        if (!deferredPrompt && !document.getElementById("retuInstallBanner")) {
            showInstallBanner(true);
        }
    }, 2500);

    window.addEventListener("appinstalled", () => {
        const b = document.getElementById("retuInstallBanner");
        if (b) b.remove();
    });
}