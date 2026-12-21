// cooldown-spotlight-sorter.js — Adaptive placement for Cooldown Spotlight
// Early phase: ~85% swipe 1-2 | ~5% scroll 3-4 | ~10% mid-feed
// After hitting adaptive swipe 1-2 cap (scales with active feed size): drops below Remaining into deep underdog territory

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

async function applyCooldownSpotlightPlacement() {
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

    const cooldownItems = [];
    const otherItems = [];

    for (const entry of slideEntries) {
        const tier = tierMap.get(entry.userId) || "testing";
        if (tier === "buried") continue;
        if (tier === "cooldown_spotlight") {
            cooldownItems.push(entry);
        } else {
            otherItems.push({ ...entry, tier });
        }
    }

    if (cooldownItems.length === 0) return;

    cooldownItems.sort((a, b) => b.likes - a.likes);
    const mixedCooldown = interleaveByUser(cooldownItems);

    // Adaptive swipe 1-2 hit threshold: scales dynamically with active creator pool size
    // (e.g. min 4 hits when small, growing automatically as more active creators join Retu)
    const activeCreatorCount = Math.max(userIds.length, 1);
    const adaptiveTopHitCap = Math.max(4, Math.min(25, Math.ceil(activeCreatorCount * 1.5)));

    const storageKey = "retu_cooldown_top_hits";
    let topHits = parseInt(localStorage.getItem(storageKey) || "0", 10) || 0;
    const isBurnedOut = topHits >= adaptiveTopHitCap;

    let finalOrder = [...otherItems];
    const roll = Math.random();
    let startIndex;
    let spreadGap;

    if (!isBurnedOut) {
        // PHASE 1: Well above other tiers at swipe 1-2 until adaptive hit cap is reached
        if (roll < 0.85) {
            // ~85% highly likely: opening swipes 1-2 (index 0 or 1)
            startIndex = Math.random() < 0.55 ? 0 : 1;
            spreadGap = 6;
            topHits += 1;
            localStorage.setItem(storageKey, String(topHits));
        } else if (roll < 0.90) {
            // ~5% extremely rare: scrolls 3-4 (index 2 or 3)
            startIndex = Math.random() < 0.5 ? 2 : 3;
            spreadGap = 5;
        } else {
            // ~10% natural breather below Remaining
            const lastRemainingIdx = otherItems.map((e) => e.tier).lastIndexOf("remaining");
            startIndex = lastRemainingIdx !== -1 ? lastRemainingIdx + 1 : Math.min(4, otherItems.length);
            spreadGap = 3;
        }
    } else {
        // PHASE 2: Hit swipe 1-2 too many times -> drops below Remaining into deep underdog territory
        const lastRemainingIdx = otherItems.map((e) => e.tier).lastIndexOf("remaining");
        const afterRemainingBase = lastRemainingIdx !== -1 ? lastRemainingIdx + 1 : Math.max(4, Math.floor(otherItems.length * 0.55));

        if (roll < 0.75) {
            // ~75% highly likely: deep underdog territory near the bottom of the scroll
            startIndex = Math.max(afterRemainingBase, Math.floor(otherItems.length * 0.75));
            spreadGap = 3;
        } else {
            // ~25% average: right below Remaining videos
            startIndex = Math.min(afterRemainingBase, otherItems.length);
            spreadGap = 2;
        }
    }

    mixedCooldown.forEach((item, idx) => {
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
            // Run at 750ms (right after spotlight-sorter at 300ms and grinder-sorter at 550ms)
            setTimeout(applyCooldownSpotlightPlacement, 750);
        }
    });
    observer.observe(feedContainer, { childList: true });
}