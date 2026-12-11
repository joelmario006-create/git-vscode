// 0. Hand off from Android Samsung Internet straight to Google Chrome for 1-tap PWA install
(function redirectSamsungToChrome() {
    const ua = navigator.userAgent || "";
    const isAndroid = /Android/i.test(ua);
    const isSamsungBrowser = /SamsungBrowser/i.test(ua);
    const isAlreadyStandalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true;

    if (isAndroid && isSamsungBrowser && !isAlreadyStandalone && !sessionStorage.getItem("retuChromeHandoffTried")) {
        sessionStorage.setItem("retuChromeHandoffTried", "1");
        const cleanUrl = window.location.href.replace(/^https?:\/\//i, "");
        window.location.href = `intent://${cleanUrl}#Intent;scheme=https;package=com.android.chrome;end`;
    }
})();

if (!document.querySelector('link[rel="manifest"]')) {
    const manifestLink = document.createElement("link");
    manifestLink.rel = "manifest";
    manifestLink.href = "manifest.json";
    document.head.appendChild(manifestLink);
}

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
}

const isAlreadyInstalled =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

if (!isAlreadyInstalled && !sessionStorage.getItem("retuInstallDismissed")) {
    let deferredPrompt = null;

    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredPrompt = e;
    });

    const showInstallBar = () => {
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
                    <div style="font-size: 14px; font-weight: 700; color: #ffffff;">Install Retu</div>
                    <div style="font-size: 12px; color: rgba(255,255,255,0.75);">
                        Full-screen mode on your Home Screen
                    </div>
                </div>
            </div>
            <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                <button id="retuDoInstallBtn" type="button" style="background: #2563eb; color: #ffffff; border: none; border-radius: 999px; padding: 8px 14px; font-size: 13px; font-weight: 700; cursor: pointer;">
                    Install Retu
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
                if (outcome === "accepted") banner.remove();
            } else {
                // Note: In Samsung Internet, "Add page to -> Home screen" installs the full-screen web app when manifest.json + sw.js are valid!
                alert("In Samsung Internet: Tap ≡ (bottom right) -> 'Add page to' -> 'Home screen' -> 'Add'.\n\nIn Chrome: Tap ⋮ (top right) -> 'Add to Home screen' -> 'Install'.");
            }
        });
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", showInstallBar);
    } else {
        showInstallBar();
    }
}