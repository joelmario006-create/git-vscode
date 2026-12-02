import { supabaseClient } from "./script.js";

function interleaveByCreator(videos) {
    const buckets = new Map();
    for (const video of videos) {
        const key = video.user_id || "unknown";
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(video);
    }
    const result = [];
    let added = true;
    while (added) {
        added = false;
        for (const list of buckets.values()) {
            if (list.length > 0) {
                result.push(list.shift());
                added = true;
            }
        }
    }
    return result;
}

export async function loadLiveFeed() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const { data: videos, error } = await supabaseClient
    .from("videos")
    .select("*")
    .limit(40);

    if (error || !videos || videos.length === 0) return;

    const userIds = [...new Set(videos.map((v) => v.user_id).filter(Boolean))];
    const { data: profiles } = await supabaseClient
        .from("profiles")
        .select("*")
        .in("id", userIds);

    const profileMap = new Map((profiles || []).map((p) => [p.id, p]));
    const diverseVideos = interleaveByCreator(videos);

    container.innerHTML = "";
    diverseVideos.forEach((video, index) => {
        const creator = profileMap.get(video.user_id) || {};
        const displayName = creator.username || creator.display_name || "creator";
        const color = creator.profile_color || "#007AFF";

        const slide = document.createElement("div");
        slide.className = "video-slide";
        slide.style.cssText = "position: relative; width: 100%; height: 100%; scroll-snap-align: start; background: #000000; display: flex; align-items: center; justify-content: center; overflow: hidden;";

        slide.innerHTML = `
            <div style="position: relative; width: 88%; height: 88%; background: #000000; border-radius: 18px; overflow: hidden; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 30px rgba(0,0,0,0.9);">
                <video src="${video.video_url}" playsinline loop ${index === 0 ? "autoplay muted" : ""} style="width: 100%; height: 100%; object-fit: cover; background: #000000; cursor: pointer;"></video>

                <!-- Double-Tap Center Overlay: 4-Sec Skip Back + Pause/Play Button -->
                <div class="dbl-tap-controls" style="display: none; position: absolute; inset: 0; align-items: center; justify-content: center; gap: 22px; background: rgba(0, 0, 0, 0.28); z-index: 15; pointer-events: none;">
                    <button type="button" class="dbl-rewind-4s-btn" title="Skip back 4 seconds" style="pointer-events: auto; width: 54px; height: 54px; border-radius: 50%; background: rgba(4, 16, 43, 0.85); border: 2px solid #ffffff; color: #ffffff; font-size: 13px; font-weight: 800; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 4px 16px rgba(0,0,0,0.75);">
                        ↺ 4s
                    </button>

                    <button type="button" class="dbl-play-pause-btn" title="Pause / Play" style="pointer-events: auto; width: 64px; height: 64px; border-radius: 50%; background: rgba(4, 16, 43, 0.88); border: 2px solid #ffffff; color: #ffffff; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 4px 18px rgba(0,0,0,0.8);">
                        <span class="dbl-play-icon" style="font-size: 20px; font-weight: 900; line-height: 1;">❚❚</span>
                    </button>
                </div>

                <div style="position: absolute; left: 0; right: 0; bottom: 0; height: 200px; background: linear-gradient(to top, rgba(0,0,0,0.85), rgba(0,0,0,0)); pointer-events: none;"></div>

                <div style="position: absolute; right: 12px; bottom: 84px; display: flex; flex-direction: column; align-items: center; gap: 18px; z-index: 10;">
                    <button type="button" class="feed-like-btn" data-video-id="${video.id}" style="background: transparent; border: none; color: #ffffff; display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; padding: 0;">
                        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85));">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                        </svg>
                        <span class="like-count" style="font-size: 12px; font-weight: 700; text-shadow: 0 1px 4px rgba(0,0,0,0.9);">0</span>
                    </button>

                    <button type="button" class="feed-save-btn" data-video-id="${video.id}" style="background: transparent; border: none; color: #ffffff; display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; padding: 0;">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85));">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                            <polyline points="7 10 12 15 17 10"></polyline>
                            <line x1="12" y1="15" x2="12" y2="3"></line>
                        </svg>
                        <span class="save-label" style="font-size: 12px; font-weight: 700; text-shadow: 0 1px 4px rgba(0,0,0,0.9);">Save</span>
                    </button>

                    <!-- Horizontal 3-Dots (•••) + Report Menu -->
                    <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
                        <button type="button" class="feed-more-dots-btn" title="More" style="background: transparent; border: none; color: #ffffff; display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 4px 2px;">
                            <svg width="26" height="26" viewBox="0 0 24 24" fill="#ffffff" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85));">
                                <circle cx="5" cy="12" r="2.1"/>
                                <circle cx="12" cy="12" r="2.1"/>
                                <circle cx="19" cy="12" r="2.1"/>
                            </svg>
                        </button>

                        <div class="feed-more-menu" style="display: none; position: absolute; right: 36px; bottom: 0; min-width: 130px; background: rgba(4, 16, 43, 0.96); border: 1px solid rgba(255, 255, 255, 0.22); border-radius: 12px; padding: 6px; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.85); z-index: 25;">
                            <button type="button" class="feed-report-btn" data-video-id="${video.id}" style="width: 100%; background: transparent; border: none; color: #ffffff; padding: 8px 10px; border-radius: 8px; display: flex; align-items: center; gap: 9px; font-size: 13px; font-weight: 700; cursor: pointer; text-align: left;">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
                                    <line x1="4" y1="22" x2="4" y2="15"></line>
                                </svg>
                                <span class="report-label">Report</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div style="position: absolute; left: 14px; bottom: 18px; right: 64px; color: #ffffff; font-family: Arial, sans-serif; z-index: 10;">
                    <a href="user-page.html?id=${video.user_id}" style="display: inline-flex; align-items: center; gap: 8px; text-decoration: none; color: #ffffff; font-weight: 700; font-size: 14px; margin-bottom: 6px;">
                        <span style="width: 34px; height: 34px; border-radius: 50%; background: ${color}; display: inline-flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 2px 8px rgba(0,0,0,0.6);">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="#ffffff">
                                <circle cx="12" cy="8" r="4"/>
                                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                            </svg>
                        </span>
                        <span style="text-shadow: 0 1px 6px rgba(0,0,0,0.9);">${displayName}</span>
                    </a>
                    <p style="margin: 0; font-size: 13px; line-height: 1.35; color: #f8fafc; text-shadow: 0 1px 6px rgba(0,0,0,0.95); white-space: pre-line;">${video.caption || ""}</p>
                </div>
            </div>
        `;

        const vidEl = slide.querySelector("video");
        const dblControls = slide.querySelector(".dbl-tap-controls");
        const dblRewindBtn = slide.querySelector(".dbl-rewind-4s-btn");
        const dblPlayPauseBtn = slide.querySelector(".dbl-play-pause-btn");
        const dblPlayIcon = slide.querySelector(".dbl-play-icon");
        const moreDotsBtn = slide.querySelector(".feed-more-dots-btn");
        const moreMenu = slide.querySelector(".feed-more-menu");

        let hideOverlayTimer = null;

        function updatePlayIcon() {
            dblPlayIcon.textContent = vidEl.paused ? "▶" : "❚❚";
        }

        function showDoubleTapOverlay() {
            updatePlayIcon();
            dblControls.style.display = "flex";
            clearTimeout(hideOverlayTimer);
        }

        vidEl.addEventListener("click", () => {
            if (vidEl.paused) {
                vidEl.muted = false;
                vidEl.play();
            } else {
                vidEl.pause();
            }
        });

        container.appendChild(slide);
    });
}

document.addEventListener("DOMContentLoaded", loadLiveFeed);