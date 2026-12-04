import { supabaseClient } from "./script.js";

function renderCleanHeart(heartContainer, countEl, isLiked) {
    if (!heartContainer) return;

    // Hide any old SVG/icon inside heartContainer except countEl and our clean heart
    Array.from(heartContainer.children).forEach((child) => {
        if (child !== countEl && !child.classList.contains("retu-heart-glyph")) {
            child.style.display = "none";
        }
    });

    let heartSpan = heartContainer.querySelector(".retu-heart-glyph");
    if (!heartSpan) {
        heartSpan = document.createElement("span");
        heartSpan.className = "retu-heart-glyph";
        heartSpan.style.fontSize = "26px";
        heartSpan.style.lineHeight = "1";
        heartSpan.style.display = "block";
        heartSpan.style.marginBottom = "2px";
        heartSpan.style.userSelect = "none";

        if (countEl && countEl.parentNode === heartContainer) {
            heartContainer.insertBefore(heartSpan, countEl);
        } else {
            heartContainer.prepend(heartSpan);
        }
    }

    heartSpan.textContent = isLiked ? "♥" : "♡";
    heartSpan.style.color = isLiked ? "#ffffff" : "#9ca3af";
}

async function syncProfileVideoModalLike() {
    const modal = document.getElementById("profileVideoModal");
    const vidEl = document.getElementById("modalVideoPlayer");
    if (!modal || !vidEl || getComputedStyle(modal).display === "none") return;

    const videoUrl = vidEl.currentSrc || vidEl.src;
    if (!videoUrl) return;

    const candidates = Array.from(modal.querySelectorAll("button, div, span"));
    const heartContainer = candidates.find((el) => {
        if (el.id === "profileVideoModal") return false;
        const txt = (el.innerText || "").trim();
        const hasHeart = txt.includes("♡") || txt.includes("♥") || el.querySelector("svg");
        const hasNumber = /\b\d+\b/.test(txt);
        return hasHeart && hasNumber && el.children.length <= 4;
    });

    if (!heartContainer) return;
    if (heartContainer.dataset.syncedUrl === videoUrl) return;
    heartContainer.dataset.syncedUrl = videoUrl;

    heartContainer.style.cursor = "pointer";
    const countEl = Array.from(heartContainer.querySelectorAll("*")).find((el) => /^\d+$/.test(el.textContent.trim()));

    renderCleanHeart(heartContainer, countEl, false);

    const { data: videoRow } = await supabaseClient
        .from("videos")
        .select("id")
        .eq("video_url", videoUrl)
        .maybeSingle();

    if (!videoRow?.id) return;
    const videoId = videoRow.id;

    const { data: { session } } = await supabaseClient.auth.getSession();
    const user = session?.user || null;

    let count = 0;
    let isLiked = false;

    const { count: initialCount } = await supabaseClient
        .from("likes")
        .select("*", { count: "exact", head: true })
        .eq("video_id", videoId);

    count = initialCount || 0;
    if (countEl) countEl.textContent = count;

    if (user) {
        const { data: existing } = await supabaseClient
            .from("likes")
            .select("id")
            .eq("user_id", user.id)
            .eq("video_id", videoId)
            .maybeSingle();

        if (existing) {
            isLiked = true;
            renderCleanHeart(heartContainer, countEl, true);
        }
    }

    heartContainer.onclick = async (e) => {
        e.stopPropagation();
        if (!user) {
            alert("Please sign in with Google first to like creations.");
            return;
        }
        if (isLiked) {
            isLiked = false;
            count = Math.max(0, count - 1);
            renderCleanHeart(heartContainer, countEl, false);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isLiked = true;
            count += 1;
            renderCleanHeart(heartContainer, countEl, true);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    };
}

setInterval(syncProfileVideoModalLike, 250);