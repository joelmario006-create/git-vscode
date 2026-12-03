import { supabaseClient } from "./script.js";

function renderSvgHeart(container, countEl, isLiked) {
    let svg = container.querySelector(".retu-modal-heart-svg");
    if (!svg) {
        // Hide any broken/empty original icon siblings except countEl
        Array.from(container.children).forEach((child) => {
            if (child !== countEl) child.style.display = "none";
        });

        svg = document.createElementNS("http://w3.org", "svg");
        svg.setAttribute("class", "retu-modal-heart-svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", "28");
        svg.setAttribute("height", "28");
        svg.setAttribute("stroke-width", "2.2");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.style.cssText = "display: block; margin: 0 auto 2px; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85));";

        const path = document.createElementNS("http://w3.org", "path");
        path.setAttribute("d", "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z");
        svg.appendChild(path);

        container.insertBefore(svg, countEl || container.firstChild);
    }

    const color = isLiked ? "#ffffff" : "#9ca3af";
    svg.setAttribute("fill", isLiked ? "#ffffff" : "none");
    svg.setAttribute("stroke", color);
}

async function syncProfileVideoModalLike() {
    const modal = document.getElementById("profileVideoModal");
    const vidEl = document.getElementById("modalVideoPlayer");
    if (!modal || !vidEl || getComputedStyle(modal).display === "none") return;

    const videoUrl = vidEl.currentSrc || vidEl.src;
    if (!videoUrl) return;

    // Locate the heart button/container inside #profileVideoModal
    const candidates = Array.from(modal.querySelectorAll("button, div, span"));
    const heartContainer = candidates.find((el) => {
        if (el.id === "profileVideoModal") return false;
        const txt = (el.innerText || "").trim();
        const hasHeart = txt.includes("♡") || txt.includes("♥") || el.querySelector("svg");
        const hasNumber = /\b\d+\b/.test(txt);
        return hasHeart && hasNumber && el.children.length <= 3;
    });

    if (!heartContainer) return;
    if (heartContainer.dataset.syncedUrl === videoUrl) return;
    heartContainer.dataset.syncedUrl = videoUrl;

    heartContainer.style.cursor = "pointer";
    const countEl = Array.from(heartContainer.querySelectorAll("*")).find((el) => /^\d+$/.test(el.textContent.trim()));

    renderSvgHeart(heartContainer, countEl, false);

    // Match exact video row in Supabase by video_url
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
            renderSvgHeart(heartContainer, countEl, true);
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
            renderSvgHeart(heartContainer, countEl, false);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isLiked = true;
            count += 1;
            renderSvgHeart(heartContainer, countEl, true);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    };
}

setInterval(syncProfileVideoModalLike, 250);