function isAnyIPad() {
    const ua = navigator.userAgent || "";
    const platform = navigator.platform || "";
    const touchPoints = navigator.maxTouchPoints || 0;
    const isIPadUA = /iPad/i.test(ua);
    const isIPadOSDesktopMode = (/Macintosh/i.test(ua) || /MacIntel/i.test(platform)) && touchPoints > 1;
    return isIPadUA || isIPadOSDesktopMode;
}

if (isAnyIPad()) {
    const showIPadFeedModal = () => {
        if (document.getElementById("retuIPadEarlyAccessGate")) return;

        // Keep background videos rolling silently behind the card
        const muteAllVideos = () => {
            document.querySelectorAll("video").forEach((v) => {
                v.muted = true;
                v.volume = 0;
                if (v.paused) {
                    v.play().catch(() => {});
                }
            });
        };
        muteAllVideos();
        setInterval(muteAllVideos, 400);

        const gate = document.createElement("div");
        gate.id = "retuIPadEarlyAccessGate";
        gate.style.cssText = [
            "position: fixed",
            "inset: 0",
            "width: 100vw",
            "height: 100dvh",
            "background: rgba(0, 0, 0, 0.35)",
            "display: flex",
            "align-items: center",
            "justify-content: center",
            "padding: 24px",
            "z-index: 2147483647",
            "pointer-events: auto",
            "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
        ].join(";");

        gate.innerHTML = `
            <div style="width: 100%; max-width: 340px; background: #ffffff; border-radius: 22px; padding: 30px 24px 24px; text-align: center; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);">
                <div style="display: flex; justify-content: center; margin-bottom: 16px;">
                    <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
                        <rect x="14" y="8" width="32" height="44" rx="5" stroke="#111827" stroke-width="3.6" fill="#ffffff"/>
                        <circle cx="30" cy="46" r="1.8" fill="#111827"/>
                        <circle cx="46" cy="46" r="11" fill="#111827"/>
                        <path d="M46 40.5V47" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>
                        <circle cx="46" cy="51.2" r="1.6" fill="#ffffff"/>
                    </svg>
                </div>

                <p style="font-size: 17px; font-weight: 500; line-height: 1.45; color: #111827; margin: 0 0 24px;">
                    IPad is currently giving us trouble developing properly,so it will be unavailable for Retu early access.
                </p>

                <button id="retuIPadLeaveBtn" type="button" style="width: 100%; padding: 13px 16px; border: none; border-radius: 10px; background: #e5e9f0; color: #1f2937; font-size: 16px; font-weight: 600; cursor: pointer;">
                    Leave
                </button>
            </div>
        `;

        document.body.appendChild(gate);

        document.getElementById("retuIPadLeaveBtn").addEventListener("click", () => {
            window.location.href = "index.html";
        });
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", showIPadFeedModal);
    } else {
        showIPadFeedModal();
    }
}