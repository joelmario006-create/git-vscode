// recents-testing-sorter.js — Standalone lifecycle & placement odds for Recents.testing
// Active test odds: 0% swipe 1-2 | ~6% extremely rare scroll 3-4 | ~94% average deep in scroll
// Post-cap phase: slows down for several hours (4 hrs) with 35% odds of extra underdog views (excluded from test_views), then buries/promotes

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

async function applyRecentsTestingPlacement() {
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
            .select("id, user_id, views, test_views, created_at, recents_bucket, test_cooldown_until, grace_roll_won")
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

    const activeTesting = [];
    const graceUnderdogs = [];
    const otherSlides = [];
    const now = Date.now();
    const COOLDOWN_HOURS_MS = 4 * 60 * 60 * 1000; // 4-hour post-test slowdown preparation window

    for (const entry of slideEntries) {
        const tier = tierMap.get(entry.userId) || "testing";
        if (tier === "buried") {
            entry.slide.remove();
            continue;
        }

        const vData = videoMap.get(entry.videoId);
        if (tier === "testing" || tier === "catch_up") {
            const history = byUser.get(entry.userId) || [];
            const batch = tier === "catch_up" ? history.slice(-3) : history.slice(0, 3);
            const idx = batch.findIndex((item) => String(item.id) === entry.videoId);

            // 4th+ waiting uploads stay off feed until the 3-video test batch resolves
            if (idx === -1) {
                entry.slide.remove();
                continue;
            }

            const cap = idx === 0 ? 20 : idx === 1 ? 15 : 10;
            // Strictly checks test_views (first-impression cap), ignoring bonus underdog views
            const recordedTestViews = Number(vData?.test_views) || 0;

            if ((vData?.recents_bucket || "none") !== "recents_testing") {
                supabaseClient
                    .from("videos")
                    .update({ recents_bucket: "recents_testing" })
                    .eq("id", vData.id)
                    .then(() => {});
            }

            if (recordedTestViews < cap) {
                // PHASE 1: Active test window (still collecting 20 -> 15 -> 10 first-impression views)
                activeTesting.push({ ...entry, createdAt: vData?.created_at || "" });
            } else {
                // PHASE 2: Finished test cap -> enters 4-hour slowdown with 35% underdog grace odds
                let cooldownUntilMs = vData?.test_cooldown_until
                    ? new Date(vData.test_cooldown_until).getTime()
                    : 0;
                let wonGrace = vData?.grace_roll_won;

                if (!cooldownUntilMs || wonGrace === null || wonGrace === undefined) {
                    cooldownUntilMs = now + COOLDOWN_HOURS_MS;
                    wonGrace = Math.random() < 0.35; // 35% odds of getting a few extra underdog views
                    supabaseClient
                        .from("videos")
                        .update({
                            test_cooldown_until: new Date(cooldownUntilMs).toISOString(),
                            grace_roll_won: wonGrace
                        })
                        .eq("id", vData.id)
                        .then(() => {});
                }

                // Slows down immensely (~85% throttled during the 4-hour window) & only allows 35% winners
                const withinGraceWindow = now < cooldownUntilMs;
                const trickleAllowed = Math.random() < 0.15;

                if (wonGrace && withinGraceWindow && trickleAllowed) {
                    graceUnderdogs.push(entry);
                } else {
                    // Failed 35% odds or cooldown expired -> hidden while AI finalizes Spotlight / Remaining / Buried
                    entry.slide.remove();
                }
            }
        } else {
            otherSlides.push(entry);
        }
    }

    let finalOrder = [...otherSlides];

    // Place Active Recents.testing:
    // 0% swipe 1-2 | ~6% extremely rare scroll 3-4 (index 2-3) | ~94% average deep in scroll
    if (activeTesting.length > 0) {
        activeTesting.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        const roll = Math.random();
        let startPos;
        let gap;

        if (roll < 0.06) {
            // ~6% extremely rare: scroll 3-4 (never swipe 1-2)
            startPos = Math.random() < 0.5 ? 2 : 3;
            gap = 6;
        } else {
            // ~94% average: deep in scroll (around 65% down the feed, never near the top)
            startPos = Math.max(5, Math.floor(finalOrder.length * 0.65));
            gap = 4;
        }

        activeTesting.forEach((item, idx) => {
            const pos = Math.min(startPos + (idx * gap), finalOrder.length);
            finalOrder.splice(pos, 0, item);
        });
    }

    // Place 35% Underdog Grace trickle videos at the very bottom (deep underdog territory)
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
            setTimeout(applyRecentsTestingPlacement, 900);
        }
    });
    observer.observe(feedContainer, { childList: true });
}