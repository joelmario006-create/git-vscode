import { supabaseClient } from "./script.js";

const params = new URLSearchParams(window.location.search);
let audioUnlocked = params.get("unmuted") === "1";
const wiredVideos = new WeakSet();

// 1. On feed.html: when user taps the Full Screen icon, pass the EXACT active video URL + unmuted state
document.addEventListener("click", (e) => {
    const enterBtn = e.target.closest("a.ipad-fs-btn");
    if (!enterBtn) return;

    let activeUrl = "";
    const slides = Array.from(document.querySelectorAll(".video-slide"));
    const midY = window.innerHeight * 0.5;
    let bestDist = Infinity;

    slides.forEach((slide) => {
        const rect = slide.getBoundingClientRect();
        const dist = Math.abs((rect.top + rect.height * 0.5) - midY);
        if (dist < bestDist) {
            bestDist = dist;
            const vid = slide.querySelector("video");
            activeUrl = vid?.getAttribute("src") || vid?.currentSrc || "";
        }
    });

    if (activeUrl) {
        e.preventDefault();
        const target = new URL("ipad-fullscreen.html", window.location.href);
        target.searchParams.set("v", activeUrl);
        target.searchParams.set("unmuted", "1");
        window.location.href = target.toString();
    }
}, true);

// 2. On ipad-fullscreen.html: observe slides, autoplay with audio, and unmute on any tap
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

    setInterval(() => {
        document.querySelectorAll("#fullScreenFeedContainer video").forEach((vid) => {
            if (!wiredVideos.has(vid)) {
                wiredVideos.add(vid);
                observer.observe(vid);
            }
        });
    }, 300);
}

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

    // Put the exact video the user tapped on feed.html FIRST at the very top
    const requestedUrl = params.get("v");
    let orderedVideos = [...videos];
    if (requestedUrl) {
        const matchIndex = orderedVideos.findIndex((v) => v.video_url === requestedUrl);
        if (matchIndex > 0) {
            const [picked] = orderedVideos.splice(matchIndex, 1);
            orderedVideos.unshift(picked);
        }
    }

    container.innerHTML = orderedVideos.map((v, idx) => `
        <div class="video-slide">
            <div>
                <video src="${v.video_url}" ${idx === 0 ? "autoplay" : ""} ${audioUnlocked ? "" : "muted"} playsinline loop preload="auto"></video>
            </div>
        </div>
    `).join("");

    // Try playing the first video immediately with sound
    const firstVid = container.querySelector("video");
    if (firstVid) {
        firstVid.muted = !audioUnlocked;
        firstVid.volume = audioUnlocked ? 1.0 : 0;
        firstVid.play().catch(() => {
            firstVid.muted = true;
            firstVid.play().catch(() => {});
        });
    }

    setupVideoObserver();
}

loadFullScreenFeed();