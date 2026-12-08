import { supabaseClient } from "./script.js";

const TOP_WINNERS_COUNT = 3; // Only push the top 3 main videos to the front

async function rankAndPushMainVideos() {
    const container = document.querySelector(".scroll-container");
    if (!container || container.dataset.mainPushApplied === "true") return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length < 2) return;

    container.dataset.mainPushApplied = "true";

    // 1. Fetch videos + all likes to score real performance
    const [{ data: videos }, { data: likes }] = await Promise.all([
        supabaseClient.from("videos").select("id, video_url, views, created_at"),
        supabaseClient.from("likes").select("video_id")
    ]);

    if (!videos || videos.length === 0) return;

    // Count likes per video_id
    const likeCounts = new Map();
    (likes || []).forEach((row) => {
        likeCounts.set(row.video_id, (likeCounts.get(row.video_id) || 0) + 1);
    });

    // 2. Score every video: (Likes * 5) + (Views * 1) + Freshness Bonus
    const now = Date.now();
    const urlToScore = new Map();

    videos.forEach((v) => {
        const likesNum = likeCounts.get(v.id) || 0;
        const viewsNum = Number(v.views) || 0;
        const ageHours = v.created_at ? (now - new Date(v.created_at).getTime()) / (1000 * 60 * 60) : 999;

        // New uploads (< 12h) get a fair test boost (+15); fades after 12h if engagement stays low
        const freshnessBonus = ageHours <= 12 ? 15 : (ageHours <= 24 ? 6 : 0);
        const totalScore = (likesNum * 5) + viewsNum + freshnessBonus;

        urlToScore.set(v.video_url, totalScore);
    });

    // 3. Sort slides from highest score to lowest score
    const scoredSlides = slides.map((slide) => {
        const vid = slide.querySelector("video");
        const url = vid?.getAttribute("src") || vid?.currentSrc || "";
        return { slide, score: urlToScore.get(url) ?? 0 };
    });

    scoredSlides.sort((a, b) => b.score - a.score);

    // 4. Separate the Top Main Winners from the rest of the posts
    const mainWinners = scoredSlides.slice(0, TOP_WINNERS_COUNT).map((item) => item.slide);
    const remainingPosts = scoredSlides.slice(TOP_WINNERS_COUNT).map((item) => item.slide);

    // Shuffle the Top 3 winners slightly so visitors don't see the exact same order every refresh
    const shuffledWinners = [...mainWinners].sort(() => Math.random() - 0.5);
    const finalOrder = [...shuffledWinners, ...remainingPosts];

    finalOrder.forEach((slide) => container.appendChild(slide));
    container.scrollTop = 0;

    const firstVideo = finalOrder[0]?.querySelector("video");
    if (firstVideo) {
        firstVideo.play().catch(() => {});
    }
}

setTimeout(rankAndPushMainVideos, 700);