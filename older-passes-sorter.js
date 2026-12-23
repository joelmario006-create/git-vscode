// older-passes-sorter.js — Standalone 6+ Day Visibility Flip for 'older_passes'
// - 95% move below 'remaining' with unpredictable natural staggering (never stuck in a rigid block)
// - Top 5% engagement leaders (likes + hook retention) roam naturally across the feed

import { supabaseClient } from "./script.js";

function preventBackToBack(orderedList) {
    const result = [...orderedList];
    for (let i = 1; i < result.length; i++) {
        if (result[i].userId && result[i].userId === result[i - 1].userId) {
            for (let j = i + 1; j < result.length; j++) {
                if (result[j].userId !== result[i - 1].userId) {
                    const temp = result[i];
                    result[i] = result[j];
                    result[j] = temp;
                    break;
                }
            }
        }
    }
    return result;
}

function engagementScore(vData, slideLikes) {
    const dbLikes = Number(vData?.likes ?? vData?.test_likes) || 0;
    const likes = Math.max(dbLikes, slideLikes || 0);
    const hookStops = Number(vData?.test_scroll_stops) || 0;
    return (likes * 3) + (hookStops * 1);
}

async function applyOlderPassesFlip() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length < 2) return;

    const slideEntries = slides.map((slide) => {
        const videoId = slide.querySelector("[data-video-id]")?.getAttribute("data-video-id") || "";
        const href = slide.querySelector("a[href*='user-page.html?id=']")?.getAttribute("href") || "";
        const userId = href.split("id=")[1]?.split("&")[0] || "";
        const likesText = slide.querySelector(".like-count")?.textContent || "0";
        const slideLikes = parseInt(likesText, 10) || 0;
        return { slide, videoId, userId, slideLikes };
    });

    const videoIds = slideEntries.map((e) => e.videoId).filter(Boolean);
    const userIds = [...new Set(slideEntries.map((e) => e.userId).filter(Boolean))];
    if (videoIds.length === 0 || userIds.length === 0) return;

    const [{ data: videos }, { data: profiles }] = await Promise.all([
        supabaseClient
            .from("videos")
            .select("id, user_id, created_at, recents_bucket, likes, test_likes, test_scroll_stops")
            .in("id", videoIds),
        supabaseClient
            .from("profiles")
            .select("id, creator_tier")
            .in("id", userIds)
    ]);

    if (!videos || !profiles) return;

    const videoMap = new Map(videos.map((v) => [String(v.id), v]));
    const tierMap = new Map(
        profiles.map((p) => [String(p.id), (p.creator_tier || "testing").trim().toLowerCase()])
    );

    const PASSED_TIERS = new Set(["grinder", "spotlight", "cooldown_spotlight", "remaining"]);
    const SIX_DAYS_MS = 6 * 24 * 60 * 60 * 1000;
    const now = Date.now();

    const activeOrder = [];
    const olderPasses = [];

    for (const entry of slideEntries) {
        const tier = tierMap.get(entry.userId) || "testing";
        if (tier === "buried") continue;

        const vData = videoMap.get(entry.videoId);
        const ageMs = vData?.created_at ? (now - new Date(vData.created_at).getTime()) : 0;

        if (PASSED_TIERS.has(tier) && vData?.created_at && ageMs >= SIX_DAYS_MS) {
            if ((vData.recents_bucket || "none") !== "older_passes") {
                supabaseClient
                    .from("videos")
                    .update({ recents_bucket: "older_passes" })
                    .eq("id", vData.id)
                    .then(() => {});
            }
            const score = engagementScore(vData, entry.slideLikes);
            olderPasses.push({ ...entry, tier, score });
        } else {
            activeOrder.push({ ...entry, tier });
        }
    }

    if (olderPasses.length === 0) return;

    // Rank strictly by engagement dominance (likes + hook retention)
    olderPasses.sort((a, b) => b.score - a.score);

    const topFivePercentCount = Math.max(1, Math.ceil(olderPasses.length * 0.05));
    const hasDominantLeader = olderPasses[0].score >= 6;
    const roamingElite = hasDominantLeader ? olderPasses.slice(0, topFivePercentCount) : [];
    const regularOlderPasses = hasDominantLeader ? olderPasses.slice(topFivePercentCount) : [...olderPasses];

    let finalOrder = [...activeOrder];

    // 1. 95% regular older_passes: move below 'remaining' with unpredictable natural staggering
    if (regularOlderPasses.length > 0) {
        for (let i = regularOlderPasses.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [regularOlderPasses[i], regularOlderPasses[j]] = [regularOlderPasses[j], regularOlderPasses[i]];
        }

        const lastRemainingIdx = finalOrder.map((e) => e.tier).lastIndexOf("remaining");
        const baseStart = lastRemainingIdx !== -1
            ? lastRemainingIdx + 1
            : Math.max(3, Math.floor(finalOrder.length * 0.65));

        regularOlderPasses.forEach((item, idx) => {
            const jitter = Math.floor(Math.random() * 3);
            const pos = Math.min(baseStart + (idx * 2) + jitter, finalOrder.length);
            finalOrder.splice(pos, 0, item);
        });
    }

    // 2. Top 5% engagement leaders: roam naturally across the feed (never uncontrollably on swipe #1-2)
    if (roamingElite.length > 0) {
        roamingElite.forEach((item, idx) => {
            const minSlot = Math.min(2, finalOrder.length);
            const maxSlot = Math.max(minSlot + 1, Math.floor(finalOrder.length * 0.75));
            const randomSlot = minSlot + Math.floor(Math.random() * (maxSlot - minSlot + 1));
            const pos = Math.min(randomSlot + (idx * 4), finalOrder.length);
            finalOrder.splice(pos, 0, item);
        });
    }

    finalOrder = preventBackToBack(finalOrder);

    finalOrder.forEach((entry, index) => {
        const vid = entry.slide.querySelector("video");
        if (vid) {
            if (index === 0) {
                vid.muted = true;
                vid.play().catch(() => {});
            } else {
                vid.pause();
            }
        }
        container.appendChild(entry.slide);
    });

    container.scrollTop = 0;
}

const feedContainer = document.querySelector(".scroll-container");
if (feedContainer) {
    let ran = false;
    const observer = new MutationObserver(() => {
        if (!ran && feedContainer.querySelector(".video-slide")) {
            ran = true;
            observer.disconnect();
            // Runs at 1150ms (right after recents-pass-sorter.js at 1000ms)
            setTimeout(applyOlderPassesFlip, 1150);
        }
    });
    observer.observe(feedContainer, { childList: true });
}