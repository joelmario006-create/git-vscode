import { supabaseClient } from "./script.js";

const QUALIFY_MIN_LIKES = 4;     // Must earn at least 4 likes...
const TEST_VIEW_LIMIT = 50;      // ...and reach at least 50 views first

const QUALIFIER_ACCOUNT_IDS = new Set([
    "b6c5cca0-5e64-410b-8a5b-2b6d9e0022aa",
    "e845526b-24d9-46ad-9c90-27dc417c21f6",
    "2433a631-c18a-4e54-ac17-d03c5cd86410",
    "1051b1d8-d22f-4fc1-b285-0143b93439b5"
]);

function classifyVideo(views, likes, hasQualifierLike) {
    // 1. STRICT 50-VIEW GATE: Anything under 50 views stays in Testing
    if (views < TEST_VIEW_LIMIT) {
        return "TESTING";
    }

    // 2. AT 50+ VIEWS -> QUALIFIED FOR MAIN PUSH:
    if (likes >= QUALIFY_MIN_LIKES || hasQualifierLike) {
        return "QUALIFIED";
    }

    // 3. AT 50+ VIEWS WITH < 4 LIKES (and no qualifier like) -> FLAGGED AS REMAINING
    return "FLAGGED_REMAINING";
}

async function runQualificationPush() {
    const container = document.querySelector(".scroll-container");
    if (!container || container.dataset.qualifyPushApplied === "true") return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length < 2) return;

    container.dataset.qualifyPushApplied = "true";

    const [{ data: videos }, { data: likes }] = await Promise.all([
        supabaseClient.from("videos").select("id, video_url, views, created_at"),
        supabaseClient.from("likes").select("video_id, user_id")
    ]);

    if (!videos || videos.length === 0) return;

    const likeCounts = new Map();
    const qualifierLikedVideos = new Set();

    (likes || []).forEach((row) => {
        likeCounts.set(row.video_id, (likeCounts.get(row.video_id) || 0) + 1);
        if (QUALIFIER_ACCOUNT_IDS.has(row.user_id)) {
            qualifierLikedVideos.add(row.video_id);
        }
    });

    const urlToTier = new Map();
    const urlToRatio = new Map();

    videos.forEach((v) => {
        const viewsNum = Number(v.views) || 0;
        const likesNum = likeCounts.get(v.id) || 0;
        const hasQualifierLike = qualifierLikedVideos.has(v.id);

        const tier = classifyVideo(viewsNum, likesNum, hasQualifierLike);
        const ratio = viewsNum > 0 ? likesNum / viewsNum : likesNum;

        urlToTier.set(v.video_url, tier);
        urlToRatio.set(v.video_url, ratio);
    });

    const qualifiedSlides = [];
    const testingSlides = [];
    const flaggedRemainingSlides = [];

    slides.forEach((slide) => {
        const vid = slide.querySelector("video");
        const url = vid?.getAttribute("src") || vid?.currentSrc || "";
        const tier = urlToTier.get(url) || "TESTING";

        slide.dataset.pushTier = tier;

        if (tier === "QUALIFIED") {
            qualifiedSlides.push({ slide, ratio: urlToRatio.get(url) || 0 });
        } else if (tier === "FLAGGED_REMAINING") {
            flaggedRemainingSlides.push(slide);
        } else {
            testingSlides.push(slide);
        }
    });

    qualifiedSlides.sort((a, b) => b.ratio - a.ratio);

    const finalOrder = [
        ...qualifiedSlides.map((q) => q.slide),
        ...testingSlides,
        ...flaggedRemainingSlides
    ];

    finalOrder.forEach((slide) => container.appendChild(slide));
    container.scrollTop = 0;

    const firstVideo = finalOrder[0]?.querySelector("video");
    if (firstVideo) {
        firstVideo.play().catch(() => {});
    }
}

setTimeout(runQualificationPush, 700);