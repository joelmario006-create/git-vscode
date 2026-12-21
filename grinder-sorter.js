// grinder-sorter.js — Standalone probability sorter for Grinder tier (5% swipe 1-2 | 10% scroll 3-4 | 85% entering Remaining yard)

import { supabaseClient } from "./script.js";

function interleaveByUser(entries) {
    const buckets = new Map();
    for (const item of entries) {
        const key = item.userId || "unknown";
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(item);
    }
    const mixed = [];
    let added = true;
    while (added) {
        added = false;
        for (const list of buckets.values()) {
            if (list.length > 0) {
                mixed.push(list.shift());
                added = true;
            }
        }
    }
    return mixed;
}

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

async function applyGrinderPlacement() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length < 2) return;

    const slideEntries = slides.map((slide) => {
        const href = slide.querySelector("a[href*='user-page.html?id=']")?.getAttribute("href") || "";
        const userId = href.split("id=")[1]?.split("&")[0] || "";
        const likesText = slide.querySelector(".like-count")?.textContent || "0";
        const likes = parseInt(likesText, 10) || 0;
        return { slide, userId, likes };
    });

    const userIds = [...new Set(slideEntries.map((e) => e.userId).filter(Boolean))];
    if (userIds.length === 0) return;

    const { data: profiles } = await supabaseClient
        .from("profiles")
        .select("id, creator_tier")
        .in("id", userIds);

    if (!profiles) return;

    const tierMap = new Map(
        profiles.map((p) => [String(p.id), (p.creator_tier || "testing").trim().toLowerCase()])
    );

    const grinders = [];
    const nonGrinders = [];

    for (const entry of slideEntries) {
        const tier = tierMap.get(entry.userId) || "testing";
        if (tier === "buried") continue;
        if (tier === "grinder") {
            grinders.push(entry);
        } else {
            nonGrinders.push({ ...entry, tier });
        }
    }

    if (grinders.length === 0) return;

    grinders.sort((a, b) => b.likes - a.likes);
    const mixedGrinders = interleaveByUser(grinders);

    // Find the first Spotlight video's position so we can place Grinder right after it entering the Remaining yard
    const firstSpotlightIdx = nonGrinders.findIndex((e) => e.tier === "spotlight");
    const firstRemainingIdx = nonGrinders.findIndex((e) => e.tier === "remaining");

    const roll = Math.random();
    let startIndex;
    let spreadGap;

    if (roll < 0.05) {
        // ~5% extremely rare: opening swipes 1-2
        startIndex = Math.random() < 0.4 ? 0 : 1;
        spreadGap = 7;
    } else if (roll < 0.15) {
        // ~10% very rare: scrolls 3-4
        startIndex = Math.random() < 0.5 ? 2 : 3;
        spreadGap = 5;
    } else {
        // ~85% highly likely: right after Spotlight as the lead video entering the Remaining yard
        if (firstSpotlightIdx !== -1) {
            startIndex = firstSpotlightIdx + 1;
        } else if (firstRemainingIdx !== -1) {
            startIndex = firstRemainingIdx;
        } else {
            startIndex = Math.min(3, nonGrinders.length);
        }
        spreadGap = 3;
    }

    let finalOrder = [...nonGrinders];
    mixedGrinders.forEach((item, idx) => {
        const pos = Math.min(startIndex + (idx * spreadGap), finalOrder.length);
        finalOrder.splice(pos, 0, item);
    });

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
            // Run at 550ms (right after spotlight-sorter.js finishes at 300ms)
            setTimeout(applyGrinderPlacement, 550);
        }
    });
    observer.observe(feedContainer, { childList: true });
}