import { supabaseClient } from "./script.js";

async function injectMobileActionButtons() {
    const slides = document.querySelectorAll(".video-slide");
    if (slides.length === 0) return;

    const { data: videos } = await supabaseClient.from("videos").select("id, video_url");
    const urlToId = new Map((videos || []).map((v) => [v.video_url, v.id]));

    slides.forEach((slide) => {
        const card = slide.firstElementChild;
        const vidEl = slide.querySelector("video");
        if (!card || !vidEl || card.querySelector(".feed-like-btn")) return;

        const videoUrl = vidEl.getAttribute("src") || vidEl.currentSrc;
        const videoId = urlToId.get(videoUrl) || "";

        const actionStack = document.createElement("div");
        actionStack.className = "mobile-action-stack";
        actionStack.style.cssText = [
            "position: absolute",
            "right: 12px",
            "bottom: 84px",
            "display: flex",
            "flex-direction: column",
            "align-items: center",
            "gap: 18px",
            "z-index: 20"
        ].join(";");

        actionStack.innerHTML = `
            <button type="button" class="feed-like-btn" data-video-id="${videoId}" style="background: transparent; border: none; color: #ffffff; display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; padding: 0;">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85));">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
                <span class="like-count" style="font-size: 12px; font-weight: 700; text-shadow: 0 1px 4px rgba(0,0,0,0.9);">0</span>
            </button>

            <button type="button" class="feed-save-btn" data-video-id="${videoId}" style="background: transparent; border: none; color: #ffffff; display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; padding: 0;">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85));">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="7 10 12 15 17 10"></polyline>
                    <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                <span class="save-label" style="font-size: 12px; font-weight: 700; text-shadow: 0 1px 4px rgba(0,0,0,0.9);">Save</span>
            </button>

            <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
                <button type="button" class="feed-more-dots-btn" title="More" style="background: transparent; border: none; color: #ffffff; display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 4px 2px;">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffffff" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85));">
                        <circle cx="5" cy="12" r="2.1"/>
                        <circle cx="12" cy="12" r="2.1"/>
                        <circle cx="19" cy="12" r="2.1"/>
                    </svg>
                </button>
                <div class="feed-more-menu" style="display: none; position: absolute; right: 34px; bottom: 0; min-width: 125px; background: rgba(4, 16, 43, 0.96); border: 1px solid rgba(255, 255, 255, 0.22); border-radius: 12px; padding: 6px; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.85); z-index: 30;">
                    <button type="button" class="feed-report-btn" data-video-id="${videoId}" style="width: 100%; background: transparent; border: none; color: #ffffff; padding: 8px 10px; border-radius: 8px; display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 700; cursor: pointer; text-align: left;">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
                            <line x1="4" y1="22" x2="4" y2="15"></line>
                        </svg>
                        <span class="report-label">Report</span>
                    </button>
                </div>
            </div>
        `;

        const dotsBtn = actionStack.querySelector(".feed-more-dots-btn");
        const menu = actionStack.querySelector(".feed-more-menu");
        dotsBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            menu.style.display = menu.style.display === "block" ? "none" : "block";
        });

        card.appendChild(actionStack);
    });
}

setInterval(injectMobileActionButtons, 400);