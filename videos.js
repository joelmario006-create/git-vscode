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

    const { data: { session } } = await supabaseClient.auth.getSession();
    const currentUser = session?.user || null;

    const { data: videos, error } = await supabaseClient
        .from("videos")
        .select("*")
        .limit(40);

    if (error || !videos || videos.length === 0) return;

    const videoIds = videos.map((v) => v.id);
    const userIds = [...new Set(videos.map((v) => v.user_id).filter(Boolean))];

    const [profilesRes, likesRes, userLikesRes, userSavesRes, userReportsRes] = await Promise.all([
        supabaseClient.from("profiles").select("*").in("id", userIds),
        supabaseClient.from("likes").select("video_id").in("video_id", videoIds),
        currentUser
            ? supabaseClient.from("likes").select("video_id").eq("user_id", currentUser.id).in("video_id", videoIds)
            : Promise.resolve({ data: [] }),
        currentUser
            ? supabaseClient.from("saves").select("video_id").eq("user_id", currentUser.id).in("video_id", videoIds)
            : Promise.resolve({ data: [] }),
        currentUser
            ? supabaseClient.from("reports").select("video_id").eq("user_id", currentUser.id).in("video_id", videoIds)
            : Promise.resolve({ data: [] })
    ]);

    const profileMap = new Map((profilesRes.data || []).map((p) => [p.id, p]));

    const likeCounts = new Map();
    (likesRes.data || []).forEach((row) => {
        likeCounts.set(row.video_id, (likeCounts.get(row.video_id) || 0) + 1);
    });

    const likedSet = new Set((userLikesRes.data || []).map((row) => row.video_id));
    const savedSet = new Set((userSavesRes.data || []).map((row) => row.video_id));
    const reportedSet = new Set((userReportsRes.data || []).map((row) => row.video_id));

    const diverseVideos = interleaveByCreator(videos);

    container.innerHTML = "";
    diverseVideos.forEach((video, index) => {
        const creator = profileMap.get(video.user_id) || {};
        const displayName = creator.username || creator.display_name || "creator";
        const color = creator.profile_color || "#007AFF";

        let count = likeCounts.get(video.id) || 0;
        let isLiked = likedSet.has(video.id);
        let isSaved = savedSet.has(video.id);
        let isReported = reportedSet.has(video.id);

        const slide = document.createElement("div");
        slide.className = "video-slide";
        slide.style.cssText = "position: relative; width: 100%; height: 100%; scroll-snap-align: start; background: #000000; display: flex; align-items: center; justify-content: center; overflow: hidden;";

        slide.innerHTML = `
            <div style="position: relative; width: 88%; height: 88%; background: #000000; border-radius: 18px; overflow: hidden; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 30px rgba(0,0,0,0.9);">
                <video src="${video.video_url}" playsinline loop ${index === 0 ? "autoplay muted" : ""} style="width: 100%; height: 100%; object-fit: cover; background: #000000; cursor: pointer;"></video>

                <!-- Center Pause/Play Overlay Badge -->
                <div class="center-pause-indicator" style="display: none; position: absolute; inset: 0; align-items: center; justify-content: center; pointer-events: none; z-index: 8;">
                    <div style="width: 60px; height: 60px; border-radius: 50%; background: rgba(0,0,0,0.52); border: 2px solid rgba(255,255,255,0.85); display: flex; align-items: center; justify-content: center;">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="#ffffff" style="margin-left: 3px;">
                            <polygon points="5 3 19 12 5 21 5 3"></polygon>
                        </svg>
                    </div>
                </div>

                <div style="position: absolute; left: 0; right: 0; bottom: 0; height: 240px; background: linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0)); pointer-events: none;"></div>

                <!-- Inside-video Action Stack: Like + Save + Horizontal 3-Dots (•••) -->
                <div style="position: absolute; right: 12px; bottom: 52px; display: flex; flex-direction: column; align-items: center; gap: 16px; z-index: 10;">
                    <button type="button" class="feed-like-btn" data-video-id="${video.id}" style="background: transparent; border: none; color: #ffffff; display: flex; flex-direction: column; align-items: center; gap: 3px; cursor: pointer; padding: 0;">
                        <svg class="like-icon" width="28" height="28" viewBox="0 0 24 24" fill="${isLiked ? "#ef4444" : "none"}" stroke="${isLiked ? "#ef4444" : "#ffffff"}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85)); transition: transform 0.15s ease;">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                        </svg>
                        <span class="like-count" style="font-size: 11.5px; font-weight: 700; text-shadow: 0 1px 4px rgba(0,0,0,0.9);">${count}</span>
                    </button>

                    <button type="button" class="feed-save-btn" data-video-id="${video.id}" style="background: transparent; border: none; color: ${isSaved ? "#38bdf8" : "#ffffff"}; display: flex; flex-direction: column; align-items: center; gap: 3px; cursor: pointer; padding: 0;">
                        <svg class="save-icon" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="${isSaved ? "#38bdf8" : "#ffffff"}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85));">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                            <polyline points="7 10 12 15 17 10"></polyline>
                            <line x1="12" y1="15" x2="12" y2="3"></line>
                        </svg>
                        <span class="save-label" style="font-size: 11.5px; font-weight: 700; text-shadow: 0 1px 4px rgba(0,0,0,0.9);">${isSaved ? "Saved" : "Save"}</span>
                    </button>

                    <!-- Horizontal 3-Dots Button (•••) -->
                    <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
                        <button type="button" class="feed-more-dots-btn" title="More options" style="background: transparent; border: none; color: #ffffff; display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 4px 2px;">
                            <svg width="26" height="26" viewBox="0 0 24 24" fill="#ffffff" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85));">
                                <circle cx="5" cy="12" r="2.1"/>
                                <circle cx="12" cy="12" r="2.1"/>
                                <circle cx="19" cy="12" r="2.1"/>
                            </svg>
                        </button>

                        <!-- Mini Popover Menu for Report -->
                        <div class="feed-more-menu" style="display: none; position: absolute; right: 36px; bottom: 0; min-width: 138px; background: rgba(4, 16, 43, 0.96); border: 1px solid rgba(255, 255, 255, 0.22); border-radius: 12px; padding: 6px; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.85); z-index: 25;">
                            <button type="button" class="feed-report-btn" data-video-id="${video.id}" style="width: 100%; background: transparent; border: none; color: ${isReported ? "#f59e0b" : "#ffffff"}; padding: 8px 10px; border-radius: 8px; display: flex; align-items: center; gap: 9px; font-size: 13px; font-weight: 700; cursor: pointer; text-align: left;">
                                <svg class="report-icon" width="16" height="16" viewBox="0 0 24 24" fill="${isReported ? "#f59e0b" : "none"}" stroke="${isReported ? "#f59e0b" : "#ffffff"}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
                                    <line x1="4" y1="22" x2="4" y2="15"></line>
                                </svg>
                                <span class="report-label">${isReported ? "Reported" : "Report"}</span>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Creator Avatar + Username + Caption -->
                <div style="position: absolute; left: 14px; bottom: 38px; right: 64px; color: #ffffff; font-family: Arial, sans-serif; z-index: 10;">
                    <a href="user-page.html?id=${video.user_id}" style="display: inline-flex; align-items: center; gap: 8px; text-decoration: none; color: #ffffff; font-weight: 700; font-size: 14px; margin-bottom: 6px;">
                        <span style="width: 34px; height: 34px; border-radius: 50%; background: ${color}; display: inline-flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 2px 8px rgba(0,0,0,0.6);">${displayName.charAt(0).toUpperCase()}</span>
                        ${displayName}
                    </a>
                    <p style="margin: 0; font-size: 13px; line-height: 1.4; text-shadow: 0 1px 4px rgba(0,0,0,0.9);">${video.caption || ""}</p>
                </div>
            </div>
        `;

        container.appendChild(slide);
    });
}