// test-evaluator.js — Test-Window Tracker, Auto-Spotlight Fast-Track & Top-2-of-3 Evaluator

import { supabaseClient } from "./script.js";

const TRACKED_STOPS = new Set();
const TRACKED_LIKES = new Set();
const TRACKED_FOLLOWS = new Set();

function videoScore(v) {
    const stops = Number(v?.test_scroll_stops) || 0;
    const likes = Number(v?.test_likes) || 0;
    const follows = Number(v?.test_follows) || 0;
    return (stops * 1) + (likes * 3) + (follows * 5);
}

function getTestCap(videoId, firstThree) {
    const idx = firstThree.findIndex((v) => String(v.id) === String(videoId));
    if (idx === -1) return 0;
    if (idx === 0) return 20;
    const post1Good = videoScore(firstThree[0]) >= 8;
    if (idx === 1) return post1Good ? 20 : 15;
    const post2Good = videoScore(firstThree[1]) >= 8;
    return (!post1Good && !post2Good) ? 10 : 15;
}

async function recordTestSignal(videoId, type) {
    const { data: video } = await supabaseClient
        .from("videos")
        .select("id, user_id, test_views, test_scroll_stops, test_likes, test_follows")
        .eq("id", videoId)
        .maybeSingle();

    if (!video || !video.user_id) return;

    const { data: userVideos } = await supabaseClient
        .from("videos")
        .select("id, created_at, test_scroll_stops, test_likes, test_follows")
        .eq("user_id", video.user_id)
        .order("created_at", { ascending: true })
        .limit(3);

    const cap = getTestCap(video.id, userVideos || []);
    const currentTestViews = Number(video.test_views) || 0;
    if (cap === 0 || currentTestViews >= cap) return;

    const updates = {};
    if (type === "stop") {
        updates.test_views = Math.min(currentTestViews + 1, cap);
        updates.test_scroll_stops = (Number(video.test_scroll_stops) || 0) + 1;
    } else if (type === "like") {
        updates.test_likes = (Number(video.test_likes) || 0) + 1;
    } else if (type === "follow") {
        updates.test_follows = (Number(video.test_follows) || 0) + 1;
    }

    await supabaseClient.from("videos").update(updates).eq("id", video.id);
}

export async function evaluateAllCreators() {
    const { data: videos } = await supabaseClient
        .from("videos")
        .select("id, user_id, views, test_views, test_scroll_stops, test_likes, test_follows, created_at")
        .order("created_at", { ascending: true });

    const { data: profiles } = await supabaseClient
        .from("profiles")
        .select("id, creator_tier, review_bucket, flagged_at");

    if (!videos || !profiles) return;

    const byUser = new Map();
    for (const v of videos) {
        if (!v.user_id) continue;
        if (!byUser.has(v.user_id)) byUser.set(v.user_id, []);
        byUser.get(v.user_id).push(v);
    }

    for (const profile of profiles) {
        const list = byUser.get(profile.id) || [];
        const tier = profile.creator_tier || "testing";

        // 1. Evaluate new 'testing' creators (with instant Auto-Spotlight fast-track)
        if (tier === "testing" && list.length > 0) {
            const firstThree = list.slice(0, 3);
            const scores = firstThree.map(videoScore);
            const maxSingleScore = Math.max(...scores);
            const allThreeStrong = firstThree.length >= 3 && scores.every((s) => s >= 9);

            // FAST-TRACK: 1 standout viral test video (16+ pts) OR 3/3 strong videos -> Auto Spotlight!
            if (maxSingleScore >= 16 || allThreeStrong) {
                await supabaseClient
                    .from("profiles")
                    .update({
                        creator_tier: "spotlight",
                        test_passes: allThreeStrong ? 3 : 2,
                        review_bucket: "auto_spotlight",
                        flagged_at: new Date().toISOString()
                    })
                    .eq("id", profile.id);
                continue;
            }

            if (firstThree.length < 3) continue;

            const cap0 = 20;
            const cap1 = scores[0] >= 8 ? 20 : 15;
            const cap2 = (scores[0] < 8 && scores[1] < 8) ? 10 : 15;

            const finished =
                Math.max(Number(firstThree[0].test_views) || 0, Number(firstThree[0].views) || 0) >= cap0 &&
                Math.max(Number(firstThree[1].test_views) || 0, Number(firstThree[1].views) || 0) >= cap1 &&
                Math.max(Number(firstThree[2].test_views) || 0, Number(firstThree[2].views) || 0) >= cap2;

            const topTwoScore = [...scores]
                .sort((a, b) => b - a)
                .slice(0, 2)
                .reduce((sum, s) => sum + s, 0);

            if (!finished && topTwoScore < 18) continue;

            const updates = {
                flagged_at: new Date().toISOString(),
                test_passes: topTwoScore >= 18 ? 2 : topTwoScore >= 8 ? 1 : 0,
                creator_tier: topTwoScore >= 18 ? "testing" : topTwoScore >= 8 ? "remaining" : "buried",
                review_bucket: topTwoScore >= 18 ? "2_of_3_review" : topTwoScore >= 8 ? "1_of_3_remaining" : "0_of_3_quitter"
            };

            await supabaseClient.from("profiles").update(updates).eq("id", profile.id);
        }

        // 2. Separate Consistent Grinders (3+ posts over 6-12+ days despite 0 views) from Quitters
        if (tier === "buried" && profile.flagged_at) {
            const flaggedMs = new Date(profile.flagged_at).getTime();
            const postFlagUploads = list.filter((v) => new Date(v.created_at).getTime() > flaggedMs);
            const daysFlagged = (Date.now() - flaggedMs) / (1000 * 60 * 60 * 24);

            if (postFlagUploads.length >= 3 && daysFlagged >= 6 && profile.review_bucket !== "0_of_3_grinder") {
                await supabaseClient
                    .from("profiles")
                    .update({ review_bucket: "0_of_3_grinder" })
                    .eq("id", profile.id);
            }
        }
    }
}

function initTestTracker() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const timers = new Map();
    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            const videoId = entry.target.querySelector("[data-video-id]")?.dataset?.videoId;
            if (!videoId || TRACKED_STOPS.has(videoId)) continue;

            if (entry.isIntersecting && entry.intersectionRatio >= 0.7) {
                if (!timers.has(videoId)) {
                    timers.set(videoId, setTimeout(() => {
                        TRACKED_STOPS.add(videoId);
                        timers.delete(videoId);
                        recordTestSignal(videoId, "stop");
                    }, 4500));
                }
            } else if (timers.has(videoId)) {
                clearTimeout(timers.get(videoId));
                timers.delete(videoId);
            }
        }
    }, { threshold: 0.7 });

    const bindSlides = () => {
        container.querySelectorAll(".video-slide").forEach((slide) => {
            if (!slide.dataset.testBound) {
                slide.dataset.testBound = "true";
                observer.observe(slide);
            }
        });
    };

    bindSlides();
    new MutationObserver(bindSlides).observe(container, { childList: true });

    container.addEventListener("click", (e) => {
        const slide = e.target.closest(".video-slide");
        const videoId = slide?.querySelector("[data-video-id]")?.dataset?.videoId;
        if (!videoId) return;

        if (e.target.closest(".feed-like-btn") && !TRACKED_LIKES.has(videoId)) {
            TRACKED_LIKES.add(videoId);
            recordTestSignal(videoId, "like");
        }
        const btn = e.target.closest("button");
        if (btn && (btn.textContent || "").toLowerCase().includes("follow") && !TRACKED_FOLLOWS.has(videoId)) {
            TRACKED_FOLLOWS.add(videoId);
            recordTestSignal(videoId, "follow");
        }
    }, true);

    setTimeout(evaluateAllCreators, 3000);
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTestTracker);
} else {
    initTestTracker();
}