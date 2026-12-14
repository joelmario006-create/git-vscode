import { supabaseClient } from "./script.js";

const isMobileOrTablet = () => window.innerWidth <= 900;
let audioUnlocked = false;

function applyMobileSizing() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    if (isMobileOrTablet()) {
        container.style.height = "100dvh";
        container.style.minHeight = "100dvh";
        container.style.width = "100vw";
        container.style.overflowY = "scroll";
        container.style.scrollSnapType = "y mandatory";

        // Expand the video card nicely for Android phones & iPads
        container.querySelectorAll(".video-slide > div").forEach((card) => {
            card.style.width = "95%";
            card.style.height = "84dvh";
            card.style.borderRadius = "16px";
        });
    }
}

async function ensureGuestFeedLoaded() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    // Give videos.js 600ms first; if still empty (e.g., signed-out guest), load directly
    await new Promise((r) => setTimeout(r, 600));
    if (container.querySelector(".video-slide")) {
        applyMobileSizing();
        return;
    }

    const { data: videos, error } = await supabaseClient
        .from("videos")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(40);

    if (error || !videos || videos.length === 0) return;

    const cleanVideos = videos.filter((v) => v.status !== "failed_copyright");
    if (cleanVideos.length === 0) return;

    const userIds = [...new Set(cleanVideos.map((v) => v.user_id).filter(Boolean))];
    const { data: profiles } = await supabaseClient
        .from("profiles")
        .select("*")
        .in("id", userIds);

    const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

    container.innerHTML = "";
    cleanVideos.forEach((video, index) => {
        const creator = profileMap.get(video.user_id) || {};
        const displayName = creator.username || creator.display_name || "creator";
        const color = creator.profile_color || "#007AFF";

        const slide = document.createElement("div");
        slide.className = "video-slide";
        slide.style.cssText = "position: relative; width: 100%; height: 100dvh; scroll-snap-align: start; background: #000000; display: flex; align-items: center; justify-content: center; overflow: hidden;";

        slide.innerHTML = `
            <div style="position: relative; width: 95%; height: 84dvh; background: #000000; border-radius: 16px; overflow: hidden; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 30px rgba(0,0,0,0.9);">
                <video src="${video.video_url}" playsinline webkit-playsinline loop ${index === 0 ? "autoplay muted" : ""} style="width: 100%; height: 100%; object-fit: cover; background: #000000; cursor: pointer;"></video>
                <div style="position: absolute; left: 0; right: 0; bottom: 0; height: 180px; background: linear-gradient(to top, rgba(0,0,0,0.85), rgba(0,0,0,0)); pointer-events: none;"></div>
                <div style="position: absolute; left: 14px; bottom: 18px; right: 64px; color: #ffffff; font-family: Arial, sans-serif; z-index: 10;">
                    <a href="user-page.html?id=${video.user_id}" style="display: inline-flex; align-items: center; gap: 8px; text-decoration: none; color: #ffffff; font-weight: 700; font-size: 14px; margin-bottom: 6px;">
                        <span style="width: 34px; height: 34px; border-radius: 50%; background: ${color}; display: inline-block; flex-shrink: 0; border: 2px solid #ffffff;"></span>
                        <span>${displayName}</span>
                    </a>
                    <p style="margin: 0; font-size: 13px; line-height: 1.35; color: #f8fafc; white-space: pre-line;">${video.caption || ""}</p>
                </div>
            </div>
        `;
        container.appendChild(slide);
    });

    applyMobileSizing();
}

const mobileObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        const vid = entry.target;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            vid.muted = !audioUnlocked;
            if (audioUnlocked) vid.volume = 1.0;
            vid.play().catch(() => {
                vid.muted = true;
                vid.play().catch(() => {});
            });
        } else {
            vid.pause();
        }
    });
}, { threshold: [0.6] });

function wireMobileVideos() {
    applyMobileSizing();
    document.querySelectorAll("video:not(#modalVideoPlayer)").forEach((vid) => {
        if (vid.dataset.mobileWired) return;
        vid.dataset.mobileWired = "true";
        vid.setAttribute("playsinline", "");
        vid.setAttribute("webkit-playsinline", "");
        vid.playsInline = true;
        vid.loop = true;
        mobileObserver.observe(vid);
    });
}

["touchstart", "pointerdown", "click"].forEach((evt) => {
    document.addEventListener(evt, (e) => {
        if (e.target.closest("button, a, input")) return;
        audioUnlocked = true;
        document.querySelectorAll("video:not(#modalVideoPlayer)").forEach((vid) => {
            const rect = vid.getBoundingClientRect();
            if (rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.3) {
                vid.muted = false;
                vid.removeAttribute("muted");
                vid.volume = 1.0;
                if (vid.paused) vid.play().catch(() => {});
            }
        });
    }, { capture: true, passive: true });
});

document.addEventListener("DOMContentLoaded", () => {
    ensureGuestFeedLoaded();
    wireMobileVideos();
});
window.addEventListener("resize", applyMobileSizing);
new MutationObserver(wireMobileVideos).observe(document.body, { childList: true, subtree: true });