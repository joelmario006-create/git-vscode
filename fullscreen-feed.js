import { supabaseClient } from "./script.js";

async function initFullScreenFeed() {
    const container = document.querySelector(".scroll-container") || document.body;
    const params = new URLSearchParams(window.location.search);
    const startVideoId = params.get("v");

    // 1. Fetch videos from Supabase
    const { data: videos, error } = await supabaseClient
        .from("videos")
        .select("id, video_url, user_id, created_at")
        .order("created_at", { ascending: false })
        .limit(40);

    if (error || !videos || videos.length === 0) {
        console.error("Full screen video load error:", error);
        return;
    }

    // Put the tapped video first if ?v=id was passed
    if (startVideoId) {
        const idx = videos.findIndex((v) => String(v.id) === String(startVideoId));
        if (idx > 0) {
            const [picked] = videos.splice(idx, 1);
            videos.unshift(picked);
        }
    }

    // 2. Enforce clean full-screen vertical snap scrolling without browser controls
    const style = document.createElement("style");
    style.textContent = `
        html, body {
            margin: 0 !important;
            padding: 0 !important;
            width: 100vw !important;
            height: 100dvh !important;
            background: #000000 !important;
            overflow: hidden !important;
        }
        #retuFullScreenScroller {
            width: 100vw;
            height: 100dvh;
            overflow-y: scroll;
            scroll-snap-type: y mandatory;
            -webkit-overflow-scrolling: touch;
            touch-action: pan-y;
        }
        .retu-fs-slide {
            position: relative;
            width: 100vw;
            height: 100dvh;
            scroll-snap-align: start;
            scroll-snap-stop: always;
            background: #000000;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .retu-fs-slide video {
            width: 100%;
            height: 100%;
            object-fit: cover;
            touch-action: pan-y;
        }
        .retu-fs-slide video::-webkit-media-controls {
            display: none !important;
        }
    `;
    document.head.appendChild(style);

    // Clear blank placeholder slides & build clean full-screen scroller
    let scroller = document.getElementById("retuFullScreenScroller");
    if (!scroller) {
        scroller = document.createElement("div");
        scroller.id = "retuFullScreenScroller";
        container.prepend(scroller);
    }
    scroller.innerHTML = "";

    let soundUnlocked = true;

    videos.forEach((v, i) => {
        const slide = document.createElement("div");
        slide.className = "retu-fs-slide";
        slide.dataset.videoId = v.id;

        const vid = document.createElement("video");
        vid.src = v.video_url;
        vid.loop = true;
        vid.playsInline = true;
        vid.setAttribute("playsinline", "");
        vid.setAttribute("webkit-playsinline", "");
        vid.preload = i < 2 ? "auto" : "metadata";
        vid.muted = false; // Play with volume

        slide.appendChild(vid);
        scroller.appendChild(slide);
    });

    // 3. Auto-play active slide with sound as user scrolls/swipes
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                const vid = entry.target.querySelector("video");
                if (!vid) return;

                if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
                    vid.muted = !soundUnlocked;
                    vid.play().catch(() => {
                        // Fallback if Safari requires an initial gesture before unmuting
                        vid.muted = true;
                        vid.play().catch(() => {});
                    });
                } else {
                    vid.pause();
                    vid.currentTime = 0;
                }
            });
        },
        { root: scroller, threshold: [0.65] }
    );

    scroller.querySelectorAll(".retu-fs-slide").forEach((slide) => observer.observe(slide));

    // 4. Tap anywhere on video to unmute (if Safari started muted) or toggle play/pause
    scroller.addEventListener("click", (e) => {
        if (e.target.closest("button, a, .mobile-action-stack")) return;
        const slide = e.target.closest(".retu-fs-slide");
        const vid = slide?.querySelector("video");
        if (!vid) return;

        if (vid.muted) {
            soundUnlocked = true;
            vid.muted = false;
            vid.play().catch(() => {});
            return;
        }

        if (vid.paused) {
            vid.play().catch(() => {});
        } else {
            vid.pause();
        }
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFullScreenFeed);
} else {
    initFullScreenFeed();
}