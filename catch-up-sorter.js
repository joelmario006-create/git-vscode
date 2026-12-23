// catch-up-sorter.js — Immediate 3-Newest-Video Hook Audit (Exact 20 -> 15 -> 10 Caps + Zero Free Tier Views)
// Immediately grabs the creator's 3 newest videos, resets test_views once via sentinel timestamp,
// and runs them strictly through 20 -> 15 -> 10 test views + 4-hour slowdown & 35% underdog grace extras.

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

async function applyCatchUpPlacement() {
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
        supabaseClient
            .from("videos")
            .select("id, user_id, test_views, created_at, recents_bucket, test_cooldown_until, grace_roll_won")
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

    const byUser = new Map();
    for (const v of videos) {
        const uid = String(v.user_id || "");
        if (!uid) continue;
        if (!byUser.has(uid)) byUser.set(uid, []);
        byUser.get(uid).push(v);
    }
    for (const list of byUser.values()) {
        list.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    }

    const activeCatchUp = [];
    const graceUnderdogs = [];
    const otherSlides = [];
    const now = Date.now();
    const COOLDOWN_HOURS_MS = 4 * 60 * 60 * 1000;

    for (const entry of slideEntries) {
        const tier = tierMap.get(entry.userId) || "testing";
        if (tier !== "catch_up") {
            otherSlides.push({ ...entry, tier });
            continue;
        }

        const vData = videoMap.get(entry.videoId);
        const history = byUser.get(entry.userId) || [];
        // Immediately grabs their 3 newest videos
        const batch = history.slice(-3);
        const idx = batch.findIndex((item) => String(item.id) === entry.videoId);

        if (idx === -1) {
            entry.slide.remove();
            continue;
        }

        // One-time reset using sentinel timestamp '1970-01-01T00:00:00.000Z' so already-viewed videos get a pure 20 -> 15 -> 10 test
        const alreadyReset = vData?.test_cooldown_until !== null && vData?.test_cooldown_until !== undefined;
        if (vData && !alreadyReset && (Number(vData.test_views) || 0) > 0) {
            supabaseClient
                .from("videos")
                .update({
                    recents_bucket: "recents_testing",
                    test_views: 0,
                    test_scroll_stops: 0,
                    test_likes: 0,
                    test_follows: 0,
                    test_cooldown_until: "1970-01-01T00:00:00.000Z",
                    grace_roll_won: null
                })
                .eq("id", vData.id)
                .then(() => {});
            activeCatchUp.push({ ...entry, createdAt: vData.created_at || "" });
            continue;
        }

        if (vData && (vData.recents_bucket || "none") !== "recents_testing") {
            supabaseClient
                .from("videos")
                .update({ recents_bucket: "recents_testing" })
                .eq("id", vData.id)
                .then(() => {});
        }

        const cap = idx === 0 ? 20 : idx === 1 ? 15 : 10;
        const recordedTestViews = Number(vData?.test_views) || 0;

        if (recordedTestViews < cap) {
            // PHASE 1: Active catch_up test window (collecting pure 20 -> 15 -> 10 test views)
            activeCatchUp.push({ ...entry, createdAt: vData?.created_at || "" });
        } else {
            // PHASE 2: Finished test cap -> enters 4-hour slowdown with 35% underdog grace extras
            let cooldownUntilMs = vData?.test_cooldown_until
                ? new Date(vData.test_cooldown_until).getTime()
                : 0;
            let wonGrace = vData?.grace_roll_won;

            if (cooldownUntilMs <= 0 || wonGrace === null || wonGrace === undefined) {
                cooldownUntilMs = now + COOLDOWN_HOURS_MS;
                wonGrace = Math.random() < 0.35;
                if (vData) {
                    supabaseClient
                        .from("videos")
                        .update({
                            test_cooldown_until: new Date(cooldownUntilMs).toISOString(),
                            grace_roll_won: wonGrace
                        })
                        .eq("id", vData.id)
                        .then(() => {});
                }
            }

            if (wonGrace && now < cooldownUntilMs && Math.random() < 0.15) {
                graceUnderdogs.push(entry);
            } else {
                entry.slide.remove();
            }
        }
    }

    if (activeCatchUp.length === 0 && graceUnderdogs.length === 0) return;

    let finalOrder = [...otherSlides];

    // Place active catch_up test videos: 0% swipe 1-2 | ~6% scroll 3-4 | ~94% deep scroll
    if (activeCatchUp.length > 0) {
        activeCatchUp.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        const roll = Math.random();
        const startPos = roll < 0.06
            ? (Math.random() < 0.5 ? 2 : 3)
            : Math.max(5, Math.floor(finalOrder.length * 0.65));
        const gap = roll < 0.06 ? 6 : 4;

        activeCatchUp.forEach((item, idx) => {
            const pos = Math.min(startPos + (idx * gap), finalOrder.length);
            finalOrder.splice(pos, 0, item);
        });
    }

    // Place 35% underdog grace extra views at the very bottom
    if (graceUnderdogs.length > 0) {
        finalOrder.push(...graceUnderdogs);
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
            setTimeout(applyCatchUpPlacement, 940);
        }
    });
    observer.observe(feedContainer, { childList: true });
}