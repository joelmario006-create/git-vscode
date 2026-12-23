// recents-pass-sorter.js — Standalone lifecycle & odds for Recents.pass (fresh posts from passed creators)
// Fresh window (0–6 days):
//   - Interweaves directly with cooldown_spotlight (never waits until all cooldown_spotlight channels finish)
//   - ~18% swipe 1-2 | ~55% backing up cooldown_spotlight right above remaining | ~25% interwoven with cooldown_spotlight | ~2% remaining above it
// Mature window (6+ days old — never dies, never deleted):
//   - Spotlight & Grinder take 100% of its upper spots; settles deep in scroll (~60% just above remaining, ~40% below remaining)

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

async function applyRecentsPassPlacement() {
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
            .select("id, user_id, created_at, recents_bucket")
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
    const MATURE_AGE_MS = 6 * 24 * 60 * 60 * 1000; // 6-day midpoint (5–7 day takeover window)
    const now = Date.now();

    const freshRecentsPass = [];
    const agedRecentsPass = [];
    const otherSlides = [];

    for (const entry of slideEntries) {
        const tier = tierMap.get(entry.userId) || "testing";
        if (tier === "buried") continue;

        const vData = videoMap.get(entry.videoId);
        if (PASSED_TIERS.has(tier) && vData?.created_at) {
            const ageMs = now - new Date(vData.created_at).getTime();

            if (ageMs < MATURE_AGE_MS) {
                // Active Recents.pass (0–6 days old)
                if ((vData.recents_bucket || "none") !== "recents_pass") {
                    supabaseClient
                        .from("videos")
                        .update({ recents_bucket: "recents_pass" })
                        .eq("id", vData.id)
                        .then(() => {});
                }
                freshRecentsPass.push({ ...entry, tier, createdAt: vData.created_at });
            } else {
                // Mature video (6+ days old — never dies, yields 100% of upper spots to Spotlight & Grinder)
                if ((vData.recents_bucket || "none") === "recents_pass") {
                    supabaseClient
                        .from("videos")
                        .update({ recents_bucket: "recents_pass_aged" })
                        .eq("id", vData.id)
                        .then(() => {});
                }
                agedRecentsPass.push({ ...entry, tier, createdAt: vData.created_at });
            }
        } else {
            otherSlides.push({ ...entry, tier });
        }
    }

    if (freshRecentsPass.length === 0 && agedRecentsPass.length === 0) return;

    const newestFirst = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
    freshRecentsPass.sort(newestFirst);
    agedRecentsPass.sort(newestFirst);

    let finalOrder = [...otherSlides];

    // 1. Place Fresh Recents.pass (0–6 days old):
    //    - ~18% swipe 1-2
    //    - ~55% backing up cooldown_spotlight right above remaining
    //    - ~25% interwoven right after the first cooldown_spotlight video (never waiting for all cooldown_spotlight channels)
    //    - ~2% rare surprise where remaining sits just above it
    if (freshRecentsPass.length > 0) {
        const firstCooldownIdx = finalOrder.findIndex((e) => e.tier === "cooldown_spotlight");
        const firstRemainingIdx = finalOrder.findIndex((e) => e.tier === "remaining");
        const roll = Math.random();

        let startPos;
        let gap;

        if (roll < 0.18) {
            // ~18% opening swipes 1-2
            startPos = Math.random() < 0.45 ? 0 : 1;
            gap = 4;
        } else if (roll < 0.73) {
            // ~55% backing up cooldown_spotlight right above remaining
            if (firstRemainingIdx !== -1) {
                startPos = firstRemainingIdx;
            } else if (firstCooldownIdx !== -1) {
                startPos = firstCooldownIdx + 1;
            } else {
                startPos = Math.min(3, finalOrder.length);
            }
            gap = 3;
        } else if (roll < 0.98) {
            // ~25% interwoven right below the lead cooldown_spotlight clip (so it spawns immediately without waiting)
            startPos = firstCooldownIdx !== -1 ? firstCooldownIdx + 1 : Math.min(2, finalOrder.length);
            gap = 3;
        } else {
            // ~2% rare unpredictable roll: remaining sits just above it
            startPos = firstRemainingIdx !== -1 ? Math.min(firstRemainingIdx + 1, finalOrder.length) : Math.min(5, finalOrder.length);
            gap = 3;
        }

        freshRecentsPass.forEach((item, idx) => {
            const pos = Math.min(startPos + (idx * gap), finalOrder.length);
            finalOrder.splice(pos, 0, item);
        });
    }

    // 2. Place Aged Recents.pass (6+ days old — never dies, yields 100% of top spots to Spotlight & Grinder)
    //    Deep in scroll: ~60% likely just above remaining | ~40% below remaining
    if (agedRecentsPass.length > 0) {
        const remIndices = finalOrder
            .map((e, idx) => (e.tier === "remaining" ? idx : -1))
            .filter((idx) => idx !== -1);

        const firstRem = remIndices.length > 0 ? remIndices[0] : Math.max(4, Math.floor(finalOrder.length * 0.6));
        const lastRem = remIndices.length > 0 ? remIndices[remIndices.length - 1] : finalOrder.length;

        const aboveRemaining = Math.random() < 0.60;
        const agedStart = aboveRemaining ? firstRem : Math.min(lastRem + 1, finalOrder.length);
        const agedGap = 3;

        agedRecentsPass.forEach((item, idx) => {
            const pos = Math.min(agedStart + (idx * agedGap), finalOrder.length);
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
            // Runs at 1050ms (right after spotlight, grinder, cooldown_spotlight, and recents-testing)
            setTimeout(applyRecentsPassPlacement, 1050);
        }
    });
    observer.observe(feedContainer, { childList: true });
}