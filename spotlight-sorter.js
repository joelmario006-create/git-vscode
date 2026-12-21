// spotlight-sorter.js — Standalone feed sorter with natural probability placement for Spotlight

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

async function reorderSlidesByTier() {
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
    const spotlight = [];
    const cooldownSpotlight = [];
    const remaining = [];
    const testing = [];

    for (const entry of slideEntries) {
        const tier = tierMap.get(entry.userId) || "testing";
        if (tier === "buried") continue;
        if (tier === "grinder") { grinders.push(entry); continue; }
        if (tier === "spotlight") { spotlight.push(entry); continue; }
        if (tier === "cooldown_spotlight") { cooldownSpotlight.push(entry); continue; }
        if (tier === "remaining") { remaining.push(entry); continue; }
        testing.push(entry);
    }

    const byLikesDesc = (a, b) => b.likes - a.likes;
    grinders.sort(byLikesDesc);
    spotlight.sort(byLikesDesc);
    cooldownSpotlight.sort(byLikesDesc);
    remaining.sort(byLikesDesc);

    const mixedGrinders = interleaveByUser(grinders);
    const mixedSpotlight = interleaveByUser(spotlight);
    const mixedCooldown = interleaveByUser(cooldownSpotlight);
    const mixedRemaining = interleaveByUser(remaining);
    const mixedTesting = interleaveByUser(testing);

    // Base non-spotlight wave: Grinders -> Cooldown Spotlight -> Remaining -> Testing
    const baseWave = [...mixedGrinders, ...mixedCooldown, ...mixedRemaining, ...mixedTesting];
    let finalOrder = [];

    if (mixedSpotlight.length === 0) {
        finalOrder = baseWave;
    } else {
        const roll = Math.random();
        let insertIndex;

        if (roll < 0.07) {
            // ~7% extremely rare: very first 1-2 scrolls (index 0 or 1)
            insertIndex = Math.random() < 0.4 ? 0 : 1;
        } else if (roll < 0.27) {
            // ~20% shift: first 3 scrolls (index 2 -> scroll #3)
            insertIndex = 2;
        } else if (roll < 0.82) {
            // ~55% average: first 4 scrolls (index 3 -> scroll #4)
            insertIndex = 3;
        } else {
            // ~18% slightly below average: placed just after Remaining videos
            const afterRemainingPos = mixedGrinders.length + mixedCooldown.length + mixedRemaining.length;
            insertIndex = Math.max(afterRemainingPos, 4);
        }

        // Clamp safely to available feed length
        insertIndex = Math.min(insertIndex, baseWave.length);

        finalOrder = [
            ...baseWave.slice(0, insertIndex),
            ...mixedSpotlight,
            ...baseWave.slice(insertIndex)
        ];
    }

    if (finalOrder.length === 0) return;

    // Remove buried slides cleanly
    const keepSlides = new Set(finalOrder.map((e) => e.slide));
    for (const entry of slideEntries) {
        if (!keepSlides.has(entry.slide)) entry.slide.remove();
    }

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
    let sorted = false;
    const observer = new MutationObserver(() => {
        if (!sorted && feedContainer.querySelector(".video-slide")) {
            sorted = true;
            observer.disconnect();
            setTimeout(reorderSlidesByTier, 300);
        }
    });
    observer.observe(feedContainer, { childList: true });
}