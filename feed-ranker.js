// feed-ranker.js — Sorts Retu's feed: Grinders -> Spotlight -> Cooldown Spotlight -> Remaining -> Active Test & Catch-Up Slots

import { supabaseClient } from "./script.js";

async function sortFeedByQuality() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length === 0) return;

    const slideMap = new Map();
    for (const slide of slides) {
        const id = slide.querySelector("[data-video-id]")?.dataset?.videoId;
        if (id) slideMap.set(String(id), slide);
    }

    const ids = [...slideMap.keys()];
    if (ids.length === 0) return;

    const { data: videos } = await supabaseClient.from("videos").select("*").in("id", ids);
    if (!videos || videos.length === 0) return;

    const userIds = [...new Set(videos.map((v) => v.user_id).filter(Boolean))];
    const { data: profiles } = await supabaseClient.from("profiles").select("*").in("id", userIds);

    const profileMap = new Map((profiles || []).map((p) => [p.id, p]));
    const byUser = new Map();
    for (const v of videos) {
        if (!v.user_id) continue;
        if (!byUser.has(v.user_id)) byUser.set(v.user_id, []);
        byUser.get(v.user_id).push(v);
    }
    for (const list of byUser.values()) {
        list.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    }

    const grinders = [];
    const spotlight = [];
    const cooldownSpotlight = [];
    const remaining = [];
    const testing = [];

    for (const video of videos) {
        const profile = profileMap.get(video.user_id) || {};
        const tier = (profile.creator_tier || "testing").trim().toLowerCase();

        if (tier === "buried") continue;
        if (tier === "grinder") { grinders.push(video); continue; }
        if (tier === "spotlight") { spotlight.push(video); continue; }
        if (tier === "cooldown_spotlight") { cooldownSpotlight.push(video); continue; }
        if (tier === "remaining") { remaining.push(video); continue; }

        const history = byUser.get(video.user_id) || [];

        if (tier === "catch_up") {
            const recentThree = history.slice(-3);
            const idx = recentThree.findIndex((item) => item.id === video.id);
            if (idx === -1) continue;
            const cap = idx === 0 ? 20 : idx === 1 ? 15 : 10;
            if ((Number(video.views) || 0) < cap) testing.push(video);
            continue;
        }

        const idx = history.findIndex((item) => item.id === video.id);
        if (idx === -1 || idx > 2) continue;

        const cap = idx === 0 ? 20 : idx === 1 ? 15 : 10;
        if ((Number(video.views) || 0) < cap) testing.push(video);
    }

    const byLikesDesc = (a, b) => (Number(b.likes) || 0) - (Number(a.likes) || 0);
    grinders.sort(byLikesDesc);
    spotlight.sort(byLikesDesc);
    cooldownSpotlight.sort(byLikesDesc);
    remaining.sort(byLikesDesc);

    const primary = [...grinders, ...spotlight, ...cooldownSpotlight, ...remaining];
    const ordered = [];
    let tIdx = 0;

    for (let i = 0; i < primary.length; i++) {
        ordered.push(primary[i]);
        if ((i + 1) % 5 === 0 && tIdx < testing.length) ordered.push(testing[tIdx++]);
    }
    while (tIdx < testing.length) ordered.push(testing[tIdx++]);

    if (ordered.length === 0) return;

    const keepIds = new Set(ordered.map((v) => String(v.id)));
    for (const [id, slide] of slideMap.entries()) {
        if (!keepIds.has(id)) slide.remove();
    }

    ordered.forEach((video, index) => {
        const slide = slideMap.get(String(video.id));
        if (!slide) return;
        const vid = slide.querySelector("video");
        if (vid) {
            if (index === 0) {
                vid.muted = true;
                vid.play().catch(() => {});
            } else {
                vid.pause();
            }
        }
        container.appendChild(slide);
    });

    container.scrollTo({ top: 0, behavior: "instant" });
}

function initFeedRanker() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    let done = false;
    const runOnce = () => {
        if (!done && container.querySelector(".video-slide")) {
            done = true;
            sortFeedByQuality();
        }
    };

    // Run immediately if Videos.js already rendered slides, otherwise wait for them
    runOnce();
    if (!done) {
        const obs = new MutationObserver(() => {
            if (container.querySelector(".video-slide")) {
                obs.disconnect();
                runOnce();
            }
        });
        obs.observe(container, { childList: true });
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFeedRanker);
} else {
    initFeedRanker();
}