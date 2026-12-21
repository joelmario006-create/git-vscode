// recents-sorter.js — Reads & syncs Recents.pass ('recents_pass') & Recents.testing ('recents_testing') in Supabase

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

async function applyRecentsPlacement() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length < 2) return;

    const slideEntries = slides.map((slide) => {
        const videoId = slide.querySelector("[data-video-id]")?.getAttribute("data-video-id") || "";
        const href = slide.querySelector("a[href*='user-page.html?id=']")?.getAttribute("href") || "";
        const userId = href.split("id=")[1]?.split("&")[0] || "";
        return { slide, videoId, userId };
    });

    const videoIds = slideEntries.map((e) => e.videoId).filter(Boolean);
    const userIds = [...new Set(slideEntries.map((e) => e.userId).filter(Boolean))];
    if (videoIds.length === 0 || userIds.length === 0) return;

    const [{ data: videos }, { data: profiles }] = await Promise.all([
        supabaseClient.from("videos").select("id, user_id, views, test_views, created_at, recents_bucket").in("id", videoIds),
        supabaseClient.from("profiles").select("id, creator_tier").in("id", userIds)
    ]);

    if (!videos || !profiles) return;

    const videoMap = new Map(videos.map((v) => [String(v.id), v]));
    const tierMap = new Map(
        profiles.map((p) => [String(p.id), (p.creator_tier || "testing").trim().toLowerCase()])
    );

    const PASSED_TIERS = new Set(["grinder", "spotlight", "cooldown_spotlight", "remaining"]);
    const RECENT_WINDOW_MS = 48 * 60 * 60 * 1000;
    const now = Date.now();

    const recentsPass = [];
    const recentsTesting = [];
    const baseFeed = [];

    for (const entry of slideEntries) {
        const tier = tierMap.get(entry.userId) || "testing";
        if (tier === "buried") continue;

        const vData = videoMap.get(entry.videoId);
        const ageMs = vData?.created_at ? (now - new Date(vData.created_at).getTime()) : Infinity;
        const isRecent = ageMs <= RECENT_WINDOW_MS;

        let expectedBucket = "none";
        if (PASSED_TIERS.has(tier) && isRecent) {
            expectedBucket = "recents_pass";
        } else if (tier === "testing" || tier === "catch_up") {
            expectedBucket = "recents_testing";
        }

        // Sync recents_bucket column in Supabase if it changed
        if (vData && (vData.recents_bucket || "none") !== expectedBucket) {
            supabaseClient
                .from("videos")
                .update({ recents_bucket: expectedBucket })
                .eq("id", vData.id)
                .then(() => {});
        }

        if (expectedBucket === "recents_pass") {
            recentsPass.push({ ...entry, createdAt: vData?.created_at || "" });
        } else if (expectedBucket === "recents_testing") {
            recentsTesting.push({ ...entry, createdAt: vData?.created_at || "" });
        } else {
            baseFeed.push(entry);
        }
    }

    const newestFirst = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
    recentsPass.sort(newestFirst);
    recentsTesting.sort(newestFirst);

    let finalOrder = [...baseFeed];

    // 1. Place Recents.pass (~65% scrolls 2-4 | ~20% scroll 5-6 | ~15% opening swipe #1-2)
    if (recentsPass.length > 0) {
        const passRoll = Math.random();
        const passStart = passRoll < 0.15 ? 1 : passRoll < 0.80 ? 2 : 4;
        const passGap = 4;

        recentsPass.forEach((item, idx) => {
            const pos = Math.min(passStart + (idx * passGap), finalOrder.length);
            finalOrder.splice(pos, 0, item);
        });
    }

    // 2. Place Recents.testing separately (isolated slots every 5 swipes starting at scroll #5)
    if (recentsTesting.length > 0) {
        const testStart = 4;
        const testGap = 5;

        recentsTesting.forEach((item, idx) => {
            const pos = Math.min(testStart + (idx * testGap), finalOrder.length);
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
            setTimeout(applyRecentsPlacement, 950);
        }
    });
    observer.observe(feedContainer, { childList: true });
}