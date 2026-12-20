// impressions-sheet.js — Standalone Impressions Analytics Bar & Neon Sheet for Retu

import { supabaseClient } from "./script.js";

function injectImpressionsStyles() {
    if (document.getElementById("retu-impressions-styles")) return;
    const style = document.createElement("style");
    style.id = "retu-impressions-styles";
    style.textContent = `
        #retuImpressionsBarBtn {
            width: 100%;
            margin-top: 14px;
            padding: 13px 16px;
            background: rgba(255, 255, 255, 0.06);
            border: 1px solid rgba(255, 255, 255, 0.14);
            border-radius: 12px;
            color: #ffffff;
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 15px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.15s ease, transform 0.1s ease;
        }
        #retuImpressionsBarBtn:active {
            transform: scale(0.985);
            background: rgba(255, 255, 255, 0.11);
        }
        .retu-imp-left {
            display: inline-flex;
            align-items: center;
            gap: 10px;
        }
        #retuImpressionsOverlay {
            position: fixed;
            inset: 0;
            background: radial-gradient(circle at 50% 0%, #071e46 0%, #030a1c 58%, #020612 100%);
            z-index: 999999;
            display: none;
            flex-direction: column;
            align-items: center;
            padding: 18px 18px 28px;
            color: #ffffff;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            overflow-y: auto;
        }
        .retu-imp-container {
            width: 100%;
            max-width: 420px;
            display: flex;
            flex-direction: column;
        }
        .retu-imp-header {
            display: flex;
            align-items: center;
            gap: 14px;
            padding-bottom: 14px;
            position: relative;
        }
        .retu-imp-back {
            background: transparent;
            border: none;
            color: #ffffff;
            padding: 6px;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
        }
        .retu-imp-header-title {
            display: inline-flex;
            align-items: center;
            gap: 10px;
            font-size: 20px;
            font-weight: 700;
            letter-spacing: -0.01em;
        }
        .retu-imp-glow-line {
            width: 68%;
            height: 3px;
            margin: 0 auto 24px;
            border-radius: 999px;
            background: #2596ff;
            box-shadow: 0 0 14px #2596ff, 0 0 28px rgba(37, 150, 255, 0.7);
        }
        .retu-imp-cards {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            margin-bottom: 34px;
        }
        .retu-imp-card {
            background: rgba(6, 20, 48, 0.85);
            border: 1.5px solid #2596ff;
            box-shadow: 0 0 16px rgba(37, 150, 255, 0.28), inset 0 0 12px rgba(37, 150, 255, 0.14);
            border-radius: 16px;
            padding: 16px 8px 14px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            min-height: 118px;
            pointer-events: none; /* Non-clickable for now as requested */
            user-select: none;
        }
        .retu-imp-card.bad {
            border-color: #ef4444;
            box-shadow: 0 0 18px rgba(239, 68, 68, 0.35), inset 0 0 12px rgba(239, 68, 68, 0.16);
        }
        .retu-imp-card-label {
            font-size: 12px;
            font-weight: 600;
            color: #e2e8f0;
            line-height: 1.25;
            margin-top: 8px;
        }
        .retu-imp-card-value {
            font-size: 20px;
            font-weight: 800;
            color: #ffffff;
            margin-top: 6px;
        }
        .retu-imp-card-value.good {
            font-size: 17px;
            color: #60a5fa;
            text-shadow: 0 0 10px rgba(96, 165, 250, 0.5);
        }
        .retu-imp-card-value.bad {
            font-size: 22px;
            color: #f87171;
        }
        .retu-imp-emoji {
            font-size: 36px;
            text-align: center;
            margin-bottom: 10px;
        }
        .retu-imp-headline {
            text-align: center;
            font-size: 18px;
            font-weight: 700;
            line-height: 1.38;
            color: #ffffff;
            margin: 0 0 22px;
        }
        .retu-imp-headline span.good {
            color: #38bdf8;
        }
        .retu-imp-headline span.bad {
            color: #ef4444;
        }
        .retu-imp-meter-wrap {
            position: relative;
            width: 100%;
            height: 22px;
            display: flex;
            align-items: center;
            margin-bottom: 34px;
        }
        .retu-imp-meter-track {
            width: 100%;
            height: 4px;
            border-radius: 999px;
            background: rgba(255, 255, 255, 0.22);
            position: relative;
            overflow: visible;
        }
        .retu-imp-meter-fill {
            height: 100%;
            border-radius: 999px;
            background: linear-gradient(90deg, #ffffff 0%, #38bdf8 100%);
        }
        .retu-imp-meter-fill.bad {
            background: linear-gradient(90deg, #ffffff 0%, #ef4444 100%);
        }
        .retu-imp-meter-tick {
            position: absolute;
            left: 50%;
            top: -8px;
            width: 2px;
            height: 20px;
            background: rgba(255, 255, 255, 0.75);
        }
        .retu-imp-meter-dot {
            position: absolute;
            top: 50%;
            transform: translate(-50%, -50%);
            width: 16px;
            height: 16px;
            border-radius: 50%;
            background: #ffffff;
            box-shadow: 0 0 14px 4px #38bdf8;
        }
        .retu-imp-meter-dot.bad {
            box-shadow: 0 0 14px 4px #ef4444;
        }
        .retu-imp-banner {
            width: 100%;
            padding: 16px 18px;
            border-radius: 16px;
            background: rgba(6, 20, 48, 0.88);
            border: 1.5px solid #2596ff;
            box-shadow: 0 0 20px rgba(37, 150, 255, 0.28), inset 0 0 14px rgba(37, 150, 255, 0.14);
            display: flex;
            align-items: center;
            gap: 16px;
        }
        .retu-imp-shield {
            width: 38px;
            height: 38px;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .retu-imp-banner-divider {
            width: 1.5px;
            height: 38px;
            background: rgba(56, 189, 248, 0.45);
            flex-shrink: 0;
        }
        .retu-imp-banner-text {
            font-size: 16.5px;
            font-weight: 700;
            line-height: 1.3;
            color: #ffffff;
        }
        .retu-imp-banner-text span {
            color: #38bdf8;
        }
    `;
    document.head.appendChild(style);
}

function createBarsSvg(size = 20, color = "#ffffff") {
    return `
        <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}">
            <rect x="4" y="13" width="3.5" height="7" rx="1"/>
            <rect x="10.25" y="9" width="3.5" height="11" rx="1"/>
            <rect x="16.5" y="4" width="3.5" height="16" rx="1"/>
        </svg>
    `;
}

async function openImpressionsSheet(videoSrc) {
    injectImpressionsStyles();

    let overlay = document.getElementById("retuImpressionsOverlay");
    if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "retuImpressionsOverlay";
        document.body.appendChild(overlay);
    }

    // Look up the clicked video's test metrics from Supabase
    const { data: video } = await supabaseClient
        .from("videos")
        .select("*")
        .eq("video_url", videoSrc)
        .maybeSingle();

    const views = Number(video?.views) || 0;
    const likes = Number(video?.likes) || 0;
    const testStops = Number(video?.test_scroll_stops ?? video?.scroll_stops) || 0;
    const testFollows = Number(video?.test_follows) || 0;

    // Evaluate whether the hook & first impressions passed
    const isGood = testStops >= 4 || likes >= 2 || (views >= 20 && (likes / Math.max(views, 1)) >= 0.1);
    const meterPercent = isGood
        ? Math.min(88, Math.max(58, 55 + (testStops * 3) + (likes * 4)))
        : Math.min(62, Math.max(24, 30 + (testStops * 4) + (likes * 5)));

    overlay.innerHTML = `
        <div class="retu-imp-container">
            <div class="retu-imp-header">
                <button type="button" class="retu-imp-back" id="retuImpCloseBtn" title="Back">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M15 19L8 12L15 5"></path>
                    </svg>
                </button>
                <div class="retu-imp-header-title">
                    ${createBarsSvg(22, "#38bdf8")}
                    <span>Impressions analytics</span>
                </div>
            </div>

            <div class="retu-imp-glow-line"></div>

            <!-- 3 Non-Clickable Top Cards -->
            <div class="retu-imp-cards">
                <div class="retu-imp-card">
                    ${createBarsSvg(24, "#38bdf8")}
                    <div class="retu-imp-card-label">Understand<br>Impressions</div>
                </div>

                <div class="retu-imp-card ${isGood ? "" : "bad"}">
                    ${createBarsSvg(24, isGood ? "#38bdf8" : "#ef4444")}
                    <div class="retu-imp-card-label">Test<br>Scroll Stops</div>
                    <div class="retu-imp-card-value ${isGood ? "good" : "bad"}">${testStops}</div>
                </div>

                <div class="retu-imp-card ${isGood ? "" : "bad"}">
                    ${createBarsSvg(24, isGood ? "#38bdf8" : "#ef4444")}
                    <div class="retu-imp-card-label">Likes</div>
                    <div class="retu-imp-card-value ${isGood ? "good" : "bad"}">${likes}</div>
                </div>
            </div>

            <div class="retu-imp-emoji">${isGood ? "👍" : "⚠️"}</div>
            <div class="retu-imp-headline">
                ${isGood
                    ? `Strong first impressions — <span class="good">your hook is working</span>`
                    : `Your hook needs attention — <span class="bad">test it again</span>`}
            </div>

            <div class="retu-imp-meter-wrap">
                <div class="retu-imp-meter-track">
                    <div class="retu-imp-meter-fill ${isGood ? "" : "bad"}" style="width: ${meterPercent}%"></div>
                    <div class="retu-imp-meter-tick"></div>
                    <div class="retu-imp-meter-dot ${isGood ? "" : "bad"}" style="left: ${meterPercent}%"></div>
                </div>
            </div>

            <div class="retu-imp-banner">
                <div class="retu-imp-shield">
                    <svg width="38" height="38" viewBox="0 0 38 38" fill="none" stroke="#38bdf8" stroke-width="2.2">
                        <path d="M19 3.5L32 8.5V17.5C32 26 26.5 32.2 19 35C11.5 32.2 6 26 6 17.5V8.5L19 3.5Z"/>
                        <path d="M13 19L17.5 23.5L25.5 14.5" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </div>
                <div class="retu-imp-banner-divider"></div>
                <div class="retu-imp-banner-text">
                    ${isGood
                        ? `Keep testing <span>your strongest hook</span>`
                        : `Improve <span>your hook and retest</span>`}
                </div>
            </div>
        </div>
    `;

    overlay.style.display = "flex";

    const closeBtn = document.getElementById("retuImpCloseBtn");
    if (closeBtn) {
        closeBtn.onclick = () => {
            overlay.style.display = "none";
        };
    }
}

export { openImpressionsSheet };