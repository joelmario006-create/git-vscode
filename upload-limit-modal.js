// upload-limit-modal.js — Standalone modal for file size limit on Retu

function injectUploadLimitStyles() {
    if (document.getElementById("retu-upload-limit-styles")) return;
    const style = document.createElement("style");
    style.id = "retu-upload-limit-styles";
    style.textContent = `
        .retu-limit-overlay {
            position: fixed;
            inset: 0;
            background: rgba(15, 23, 42, 0.58);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            z-index: 99999;
            opacity: 0;
            animation: retuLimitFadeIn 0.16s ease forwards;
        }
        .retu-limit-card {
            width: 100%;
            max-width: 340px;
            background: #0c1524;
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 24px;
            padding: 26px 24px 22px;
            box-shadow: 0 24px 48px rgba(0, 0, 0, 0.45);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            text-align: left;
            transform: scale(0.95);
            animation: retuLimitPopIn 0.18s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .retu-limit-title {
            margin: 0 0 12px;
            font-size: 20px;
            font-weight: 700;
            line-height: 1.25;
            letter-spacing: -0.01em;
            color: #ffffff;
        }
        .retu-limit-msg {
            margin: 0 0 26px;
            font-size: 14.5px;
            line-height: 1.5;
            color: #cbd5e1;
        }
        .retu-limit-actions {
            display: flex;
            justify-content: flex-end;
        }
        .retu-limit-ok-btn {
            background: transparent;
            border: none;
            padding: 8px 14px;
            border-radius: 10px;
            font-size: 15px;
            font-weight: 700;
            color: #1d9bf0;
            cursor: pointer;
            transition: background 0.15s ease, transform 0.1s ease;
        }
        .retu-limit-ok-btn:hover {
            background: rgba(29, 155, 240, 0.12);
        }
        .retu-limit-ok-btn:active {
            transform: scale(0.96);
        }
        @keyframes retuLimitFadeIn {
            to { opacity: 1; }
        }
        @keyframes retuLimitPopIn {
            to { transform: scale(1); }
        }
    `;
    document.head.appendChild(style);
}

export function showUploadLimitModal(fileSizeMB, maxLimitMB = 20) {
    injectUploadLimitStyles();
    return new Promise((resolve) => {
        const overlay = document.createElement("div");
        overlay.className = "retu-limit-overlay";
        overlay.innerHTML = `
            <div class="retu-limit-card" role="dialog" aria-modal="true" aria-labelledby="retuLimitTitle">
                <h3 class="retu-limit-title" id="retuLimitTitle">Video Upload Limit Exceeded</h3>
                <p class="retu-limit-msg">Your selected video is ${fileSizeMB} MB, which exceeds Retu's maximum upload limit of ${maxLimitMB} MB.</p>
                <div class="retu-limit-actions">
                    <button type="button" class="retu-limit-ok-btn" id="retuLimitOkBtn">OK</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        const close = () => {
            overlay.remove();
            resolve();
        };

        overlay.querySelector("#retuLimitOkBtn").addEventListener("click", close);
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) close();
        });
    });
}