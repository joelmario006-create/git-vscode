import { supabaseClient } from "./script.js";

function setHeartState(btn, liked, count) {
    if (!btn) return;
    const svg = btn.querySelector("svg");
    const path = btn.querySelector("path");
    const countEl = btn.querySelector(".like-count");
    const fill = liked ? "#ffffff" : "none";

    btn.dataset.liked = liked ? "true" : "false";
    if (svg) {
        svg.setAttribute("fill", fill);
        svg.style.fill = fill;
    }
    if (path) {
        path.setAttribute("fill", fill);
        path.style.fill = fill;
    }
    if (countEl && typeof count === "number") {
        countEl.textContent = String(count);
    }
}

async function syncSlideActionData(slide, videoId, user) {
    if (!videoId || slide.dataset.actionsSynced === "true") return;
    slide.dataset.actionsSynced = "true";

    const likeBtn = slide.querySelector(".feed-like-btn");
    if (!likeBtn) return;

    const { count } = await supabaseClient
        .from("likes")
        .select("*", { count: "exact", head: true })
        .eq("video_id", videoId);

    let liked = false;
    if (user) {
        const { data: existing } = await supabaseClient
            .from("likes")
            .select("id")
            .eq("user_id", user.id)
            .eq("video_id", videoId)
            .maybeSingle();
        liked = Boolean(existing);
    }

    setHeartState(likeBtn, liked, count || 0);
}

async function injectMobileActionButtons() {
    const slides = document.querySelectorAll(".video-slide");
    if (slides.length === 0) return;

    const { data: videos } = await supabaseClient.from("videos").select("id, video_url");
    const urlToId = new Map((videos || []).map((v) => [v.video_url, v.id]));

    const { data: { session } } = await supabaseClient.auth.getSession();
    const currentUser = session?.user || null;

    slides.forEach((slide) => {
        const card = slide.firstElementChild;
        const vidEl = slide.querySelector("video");
        if (!card || !vidEl) return;

        const videoUrl = vidEl.getAttribute("src") || vidEl.currentSrc;
        const videoId = urlToId.get(videoUrl) || "";

        if (!card.querySelector(".feed-like-btn")) {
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
                "z-index: 30"
            ].join(";");

            actionStack.innerHTML = `
                <button type="button" class="feed-like-btn" data-video-id="${videoId}" data-video-url="${videoUrl}" style="background: transparent; border: none; color: #ffffff; display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; padding: 4px;">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85)); pointer-events: none;">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                    <span class="like-count" style="font-size: 12px; font-weight: 700; text-shadow: 0 1px 4px rgba(0,0,0,0.9); pointer-events: none;">0</span>
                </button>

                <button type="button" class="feed-save-btn" data-video-id="${videoId}" data-video-url="${videoUrl}" style="background: transparent; border: none; color: #ffffff; display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; padding: 4px;">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85)); pointer-events: none;">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    <span class="save-label" style="font-size: 12px; font-weight: 700; text-shadow: 0 1px 4px rgba(0,0,0,0.9); pointer-events: none;">Save</span>
                </button>

                <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
                    <button type="button" class="feed-more-dots-btn" title="More" style="background: transparent; border: none; color: #ffffff; display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 6px 4px;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffffff" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85)); pointer-events: none;">
                            <circle cx="5" cy="12" r="2.1"/>
                            <circle cx="12" cy="12" r="2.1"/>
                            <circle cx="19" cy="12" r="2.1"/>
                        </svg>
                    </button>
                    <div class="feed-more-menu" style="display: none; position: absolute; right: 34px; bottom: 0; min-width: 125px; background: rgba(4, 16, 43, 0.96); border: 1px solid rgba(255, 255, 255, 0.22); border-radius: 12px; padding: 6px; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.85); z-index: 40;">
                        <button type="button" class="feed-report-btn" data-video-id="${videoId}" style="width: 100%; background: transparent; border: none; color: #ffffff; padding: 8px 10px; border-radius: 8px; display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 700; cursor: pointer; text-align: left;">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events: none;">
                                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
                                <line x1="4" y1="22" x2="4" y2="15"></line>
                            </svg>
                            <span class="report-label" style="pointer-events: none;">Report</span>
                        </button>
                    </div>
                </div>
            `;

            card.appendChild(actionStack);
        }

        if (videoId) {
            syncSlideActionData(slide, videoId, currentUser);
        }
    });
}

// Single capture-level click handler so Like, Save, •••, and Report never freeze
document.addEventListener("click", async (e) => {
    // 1. Toggle ••• More Menu
    const dotsBtn = e.target.closest(".feed-more-dots-btn");
    if (dotsBtn) {
        e.preventDefault();
        e.stopPropagation();
        const menu = dotsBtn.parentElement?.querySelector(".feed-more-menu");
        if (menu) {
            const isOpen = menu.style.display === "block";
            document.querySelectorAll(".feed-more-menu").forEach((m) => { m.style.display = "none"; });
            menu.style.display = isOpen ? "none" : "block";
        }
        return;
    }

    // 2. Report Button inside ••• menu
    const reportBtn = e.target.closest(".feed-report-btn");
    if (reportBtn) {
        e.preventDefault();
        e.stopPropagation();
        const label = reportBtn.querySelector(".report-label");
        if (label) label.textContent = "Reported";
        reportBtn.disabled = true;
        setTimeout(() => {
            const menu = reportBtn.closest(".feed-more-menu");
            if (menu) menu.style.display = "none";
        }, 500);
        return;
    }

    // Close open ••• menus when tapping elsewhere
    if (!e.target.closest(".feed-more-menu")) {
        document.querySelectorAll(".feed-more-menu").forEach((m) => { m.style.display = "none"; });
    }

    // 3. Like Button (Supabase toggle + solid white heart fill)
    const likeBtn = e.target.closest(".feed-like-btn");
    if (likeBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (likeBtn.dataset.busy === "true") return;

        const { data: { session } } = await supabaseClient.auth.getSession();
        const user = session?.user;
        if (!user) {
            alert("Please sign in with Google first to like videos.");
            return;
        }

        const videoId = likeBtn.dataset.videoId;
        if (!videoId) return;

        likeBtn.dataset.busy = "true";
        try {
            const currentlyLiked = likeBtn.dataset.liked === "true";
            const countEl = likeBtn.querySelector(".like-count");
            const currentCount = parseInt(countEl?.textContent || "0", 10) || 0;

            if (currentlyLiked) {
                setHeartState(likeBtn, false, Math.max(0, currentCount - 1));
                await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
            } else {
                setHeartState(likeBtn, true, currentCount + 1);
                await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
            }
        } finally {
            likeBtn.dataset.busy = "false";
        }
        return;
    }

    // 4. Save Button (Downloads video file & updates label)
    const saveBtn = e.target.closest(".feed-save-btn");
    if (saveBtn) {
        e.preventDefault();
        e.stopPropagation();
        const label = saveBtn.querySelector(".save-label");
        const videoUrl = saveBtn.dataset.videoUrl;
        if (label) label.textContent = "Saving...";

        try {
            if (videoUrl) {
                const res = await fetch(videoUrl);
                if (!res.ok) throw new Error(`Download failed: ${res.status}`);
                const blob = await res.blob();
                const objectUrl = URL.createObjectURL(blob);
                const downloadLink = document.createElement("a");
                downloadLink.href = objectUrl;
                downloadLink.download = decodeURIComponent(new URL(videoUrl, window.location.href).pathname.split("/").pop()) || "video";
                document.body.appendChild(downloadLink);
                downloadLink.click();
                downloadLink.remove();
                URL.revokeObjectURL(objectUrl);
                if (label) label.textContent = "Saved";
            } else if (label) {
                label.textContent = "Save";
            }
        } catch (error) {
            console.error("Unable to save video:", error);
            if (label) label.textContent = "Save";
        }
        return;
    }
});

injectMobileActionButtons();