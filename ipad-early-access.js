function isIPadDevice() {
    return /iPad|Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
}

if (isIPadDevice()) {
    const showIPadGate = () => {
        if (document.getElementById("retuIPadEarlyAccessGate")) return;

        // Pause any background videos so nothing plays behind the note
        document.querySelectorAll("video").forEach((v) => {
            try { v.pause(); v.muted = true; } catch (_) {}
        });

        const gate = document.createElement("div");
        gate.id = "retuIPadEarlyAccessGate";
        gate.style.cssText = [
            "position: fixed",
            "inset: 0",
            "width: 100vw",
            "height: 100dvh",
            "background: #04102b",
            "color: #ffffff",
            "display: flex",
            "flex-direction: column",
            "align-items: center",
            "justify-content: center",
            "text-align: center",
            "padding: 32px",
            "z-index: 2147483647",
            "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
        ].join(";");

        gate.innerHTML = `
            <div style="max-width: 440px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16); border-radius: 20px; padding: 32px 26px; box-shadow: 0 20px 50px rgba(0,0,0,0.55);">
                <div style="display: inline-block; padding: 6px 14px; border-radius: 999px; background: rgba(59,130,246,0.2); border: 1px solid rgba(59,130,246,0.45); color: #93c5fd; font-size: 13px; font-weight: 700; letter-spacing: 0.4px; margin-bottom: 16px;">
                    RETU EARLY ACCESS NOTE
                </div>
                <h1 style="font-size: 24px; font-weight: 800; margin: 0 0 14px; color: #ffffff;">
                    iPad Unavailable During Early Access
                </h1>
                <p style="font-size: 15px; line-height: 1.65; color: rgba(255,255,255,0.85); margin: 0 0 20px;">
                    iPad is currently giving us trouble developing properly, so it will be unavailable for <strong>Retu’s early access</strong> until it is well developed.
                </p>
                <div style="font-size: 13px; color: rgba(255,255,255,0.65);">
                    You can still access Retu right now on <strong>Phones</strong>, <strong>Android Tablets</strong>, and <strong>PC / Laptop</strong> browsers at <strong>retuweb.gy1.workers.dev</strong>.
                </div>
            </div>
        `;

        document.body.appendChild(gate);
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", showIPadGate);
    } else {
        showIPadGate();
    }
}