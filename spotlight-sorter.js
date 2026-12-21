// spotlight-sorter.js — Standalone feed sorter with dynamic Spotlight placement & anti-clustering spacing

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

// Prevents two videos from the exact same creator from appearing back-to-back anywhere in the final feed
function preventBackToBack(orderedList) {
    const result = [...orderedList];
    for (let i = 1; i < result.length; i++) {
        if (result[i].userId && result[i].userId === result[i - 1].userId) {
            // Find the next video from a different creator and swap cleanly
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

    const baseWave = [...mixedGrinders, ...mixedCooldown, ...mixedRemaining, ...mixedTesting];
    let finalOrder = [];

    if (mixedSpotlight.length === 0) {
        finalOrder = baseWave;
    } else {
        const roll = Math.random();
        let startIndex;
        let spreadGap;

        if (roll < 0.07) {
            // ~7% extremely rare: swipe #1-2, extra channel videos scattered far apart (7 swipes)
            startIndex = Math.random() < 0.4 ? 0 : 1;
            spreadGap = 7;
        } else if (roll < 0.27) {
            // ~20% shift: scroll #3, extra channel videos spread 5 swipes apart
            startIndex = 2;
            spreadGap = 5;
        } else if (roll < 0.82) {
            // ~55% average: scroll #4, extra channel videos split wide across the feed (5 swipes apart)
            startIndex = 3;
            spreadGap = 5;
        } else {
            // ~18% below average: placed just below Remaining with tighter spacing (2 swipes) to boost quality
            const afterRemainingPos = mixedGrinders.length + mixedCooldown.length + mixedRemaining.length;
            startIndex = Math.max(afterRemainingPos, 4);
            spreadGap = 2;
        }

        // Insert lead Spotlight video at startIndex, then distribute extra Spotlight videos across the feed by spreadGap
        finalOrder = [...baseWave];
        mixedSpotlight.forEach((spotItem, idx) => {
            const targetPos = Math.min(startIndex + (idx * spreadGap), finalOrder.length);
            finalOrder.splice(targetPos, 0, spotItem);
        });
    }

    // Final safety pass so no creator ever appears back-to-back
    finalOrder = preventBackToBack(finalOrder);

    if (finalOrder.length === 0) return;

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