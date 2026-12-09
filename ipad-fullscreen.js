import { supabaseClient } from "./script.js";

let audioUnlocked = false;
const wiredVideos = new WeakSet();

function setupVideoObserver() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            const vid = entry.target;
            if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
                vid.muted = !audioUnlocked;
                vid.volume = audioUnlocked ? 1.0 : 0;
                vid.play().catch(() => {
                    vid.muted = true;
                    vid.play().catch(() => {});
                });
            } else {
                vid.muted = true;
                vid.volume = 0;
                vid.pause();
            }
        });
    }, { threshold: [0.6] });

    // Watch both initial videos and any cloned slides added later by feed-loop.js
    setInterval(() => {
        document.querySelectorAll("#fullScreenFeedContainer video").forEach((vid) => {
            if (!wiredVideos.has(vid)) {
                wiredVideos.add(vid);
                observer.observe(vid);
            }
        });
    }, 300);
}

// First tap anywhere on the video unmutes audio cleanly
document.addEventListener("pointerup", (e) => {
    if (e.target.closest("button, a, input, .mobile-action-stack, .retu-feed-pill-wrap, .retu-feed-scrubber-wrap")) return;
    audioUnlocked = true;
    document.querySelectorAll("#fullScreenFeedContainer video").forEach((vid) => {
        const rect = vid.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.6 && rect.bottom > window.innerHeight * 0.4) {
            vid.muted = false;
            vid.volume = 1.0;
            if (vid.paused) vid.play().catch(() => {});
        }
    });
}, true);

async function loadFullScreenFeed() {
    const container = document.getElementById("fullScreenFeedContainer");
    if (!container) return;

    const { data: videos } = await supabaseClient
        .from("videos")
        .select("id, video_url")
        .order("created_at", { ascending: false });

    if (!videos || videos.length === 0) return;

    container.innerHTML = videos.map((v, idx) => `
        <div class="video-slide">
            <div>
                <video src="${v.video_url}" ${idx === 0 ? "autoplay muted" : "muted"} playsinline loop preload="auto"></video>
            </div>
        </div>
    `).join("");

    setupVideoObserver();
}

loadFullScreenFeed();