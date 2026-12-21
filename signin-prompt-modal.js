// signin-prompt-modal.js — Mobile-safe dark frosted-glass modal with tailored copy

(function initSignInPromptModal() {
    let openedAt = 0;

    function getTailoredCopy(rawText) {
        const lower = rawText.toLowerCase();

        if (lower.includes("profile")) {
            return {
                title: "Open your profile",
                body: "Sign in with Google first to view and customize your Retu profile."
            };
        }
        if (lower.includes("posting") || lower.includes("creation")) {
            return {
                title: "Post a creation",
                body: "Sign in with Google first before sharing a video on Retu."
            };
        }
        if (lower.includes("notification")) {
            return {
                title: "See notifications",
                body: "Sign in with Google first to check your likes and new followers."
            };
        }
        return {
            title: "Sign in required",
            body: rawText
        };
    }

    function injectStyles() {
        if (document.getElementById("retu-signin-modal-style")) return;
        const style = document.createElement("style");
        style.id = "retu-signin-modal-style";
        style.textContent = `
            #retuSignInModalBackdrop {
                position: fixed;
                inset: 0;
                background: rgba(5, 8, 15, 0.72);
                backdrop-filter: blur(8px);
                -webkit-backdrop-filter: blur(8px);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 20px;
                z-index: 2147483647;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
            }
            #retuSignInModalCard {
                width: 100%;
                max-width: 340px;
                background: #151e2b;
                border: 1px solid rgba(255, 255, 255, 0.12);
                border-radius: 20px;
                padding: 24px 22px 20px;
                box-shadow: 0 20px 50px rgba(0, 0, 0, 0.75);
                color: #ffffff;
                animation: retuPopIn 0.16s ease-out;
            }
            @keyframes retuPopIn {
                from { opacity: 0; transform: scale(0.95); }
                to { opacity: 1; transform: scale(1); }
            }
            #retuSignInModalTitle {
                font-size: 19px;
                font-weight: 800;
                margin: 0 0 10px;
                color: #ffffff;
            }
            #retuSignInModalText {
                font-size: 14.5px;
                line-height: 1.45;
                color: #cbd5e1;
                margin: 0 0 22px;
            }
            #retuSignInModalActions {
                display: flex;
                justify-content: flex-end;
            }
            #retuSignInOkBtn {
                background: transparent;
                border: none;
                font-size: 15px;
                font-weight: 700;
                color: #38bdf8;
                cursor: pointer;
                padding: 8px 14px;
                border-radius: 8px;
            }
            #retuSignInOkBtn:active {
                background: rgba(56, 189, 248, 0.12);
            }
        `;
        document.head.appendChild(style);
    }

    function showSignInModal(rawMessage) {
        injectStyles();
        const copy = getTailoredCopy(rawMessage);

        let backdrop = document.getElementById("retuSignInModalBackdrop");
        if (!backdrop) {
            backdrop = document.createElement("div");
            backdrop.id = "retuSignInModalBackdrop";
            backdrop.innerHTML = `
                <div id="retuSignInModalCard" role="dialog" aria-modal="true">
                    <h3 id="retuSignInModalTitle"></h3>
                    <p id="retuSignInModalText"></p>
                    <div id="retuSignInModalActions">
                        <button type="button" id="retuSignInOkBtn">OK</button>
                    </div>
                </div>
            `;
            document.body.appendChild(backdrop);

            const close = (e) => {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                if (Date.now() - openedAt < 250) return; // Ignore ghost click from the tap that opened it
                backdrop.style.display = "none";
            };

            backdrop.addEventListener("click", (e) => {
                if (e.target === backdrop) close(e);
            });
            backdrop.querySelector("#retuSignInOkBtn").addEventListener("click", close);
        }

        openedAt = Date.now();
        backdrop.querySelector("#retuSignInModalTitle").textContent = copy.title;
        backdrop.querySelector("#retuSignInModalText").textContent = copy.body;
        backdrop.style.display = "flex";
    }

    const nativeAlert = window.alert.bind(window);
    const customAlert = function (msg) {
        const text = String(msg || "");
        if (/sign in/i.test(text)) {
            showSignInModal(text);
            return;
        }
        nativeAlert(msg);
    };

    window.alert = customAlert;
    globalThis.alert = customAlert;
})();