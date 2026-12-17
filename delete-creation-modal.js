// delete-creation-modal.js — Standalone dark confirmation modal matched to Retu's design

function injectDeleteModalStyles() {
    if (document.getElementById("retu-delete-modal-styles")) return;
    const style = document.createElement("style");
    style.id = "retu-delete-modal-styles";
    style.textContent = `
        .retu-del-overlay {
            position: fixed;
            inset: 0;
            background: rgba(5, 10, 20, 0.65);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            z-index: 99999;
            opacity: 0;
            animation: retuDelFadeIn 0.16s ease forwards;
        }
        .retu-del-card {
            width: 100%;
            max-width: 340px;
            background: #151e2b;
            border: 1px solid rgba(255, 255, 255, 0.10);
            border-radius: 22px;
            padding: 26px 24px 20px;
            box-shadow: 0 24px 48px rgba(0, 0, 0, 0.65);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            text-align: left;
            transform: scale(0.95);
            animation: retuDelPopIn 0.18s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .retu-del-title {
            margin: 0 0 12px;
            font-size: 20px;
            font-weight: 700;
            line-height: 1.25;
            letter-spacing: -0.01em;
            color: #ffffff;
        }
        .retu-del-msg {
            margin: 0 0 28px;
            font-size: 14.5px;
            line-height: 1.5;
            color: #cbd5e1;
        }
        .retu-del-actions {
            display: flex;
            justify-content: flex-end;
            align-items: center;
            gap: 28px;
            padding-right: 6px;
        }
        .retu-del-btn {
            background: transparent;
            border: none;
            padding: 8px 10px;
            border-radius: 10px;
            font-size: 15px;
            font-weight: 700;
            color: #1d9bf0;
            cursor: pointer;
            transition: background 0.15s ease, transform 0.1s ease;
        }
        .retu-del-btn:hover {
            background: rgba(29, 155, 240, 0.12);
        }
        .retu-del-btn:active {
            transform: scale(0.96);
        }
        @keyframes retuDelFadeIn {
            to { opacity: 1; }
        }
        @keyframes retuDelPopIn {
            to { transform: scale(1); }
        }
    `;
    document.head.appendChild(style);
}

export function showDeleteCreationModal() {
    injectDeleteModalStyles();
    return new Promise((resolve) => {
        const overlay = document.createElement("div");
        overlay.className = "retu-del-overlay";
        overlay.innerHTML = `
            <div class="retu-del-card" role="dialog" aria-modal="true" aria-labelledby="retuDelTitle">
                <h3 class="retu-del-title" id="retuDelTitle">Delete this creation?</h3>
                <p class="retu-del-msg">This action cannot be undone. Are you sure you want to delete this creation?</p>
                <div class="retu-del-actions">
                    <button type="button" class="retu-del-btn" id="retuDelCancelBtn">Cancel</button>
                    <button type="button" class="retu-del-btn" id="retuDelConfirmBtn">OK</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        const finish = (confirmed) => {
            overlay.remove();
            resolve(confirmed);
        };

        overlay.querySelector("#retuDelCancelBtn").addEventListener("click", () => finish(false));
        overlay.querySelector("#retuDelConfirmBtn").addEventListener("click", () => finish(true));
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) finish(false);
        });
    });
}