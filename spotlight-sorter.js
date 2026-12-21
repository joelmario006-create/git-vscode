// spotlight-sorter.js — Standalone, zero-risk feed tier sorter (keeps videos.js 100% untouched)

import { supabaseClient } from "./script.js";

async function reorderSlidesByTier() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length < 2) return;

    // Map each rendered slide to its creator user_id directly from the profile link on the slide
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

    const priority = {
        grinder: 1,
        spotlight: 2,
        cooldown_spotlight: 3,
        remaining: 4,
        testing: 5,
        catch_up: 5,
        buried: 99
    };

    // Hide buried accounts and sort remaining slides by tier priority, then likes
    const visible = slideEntries.filter((e) => tierMap.get(e.userId) !== "buried");
    if (visible.length === 0) return;

    visible.sort((a, b) => {
        const rankA = priority[tierMap.get(a.userId)] ?? 5;
        const rankB = priority[tierMap.get(b.userId)] ?? 5;
        if (rankA !== rankB) return rankA - rankB;
        return b.likes - a.likes;
    });

    visible.forEach((entry, index) => {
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

// Wait until videos.js finishes rendering slides, then sort once cleanly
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