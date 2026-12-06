import { supabaseClient } from "./script.js";

function ensureHeartSVG(likeBox, countEl, isLiked) {
    if (!likeBox || !countEl) return;

    let svg = likeBox.querySelector(".retu-modal-heart-svg");
    if (!svg) {
        svg = document.createElementNS("http://w3.org", "svg");
        svg.setAttribute("class", "retu-modal-heart-svg");
        svg.setAttribute("width", "26");
        svg.setAttribute("height", "26");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("stroke", "#ffffff");
        svg.setAttribute("stroke-width", "2.2");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");

        const path = document.createElementNS("http://w3.org", "path");
        path.setAttribute("d", "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z");
        svg.appendChild(path);

        likeBox.insertBefore(svg, countEl);
    }

    const fillColor = isLiked ? "#ffffff" : "none";
    svg.setAttribute("fill", fillColor);
    svg.style.fill = fillColor;
    svg.setAttribute("stroke", "#ffffff");
    const pathEl = svg.querySelector("path");
    if (pathEl) {
        pathEl.setAttribute("fill", fillColor);
        pathEl.style.fill = fillColor;
    }
}

function wireCloseModalArrow() {
    const modal = document.getElementById("profileVideoModal");
    const vidEl = document.getElementById("modalVideoPlayer");
    if (!modal) return;

    const backBtn = document.getElementById("closeProfileModalBtn") || modal.querySelector("button");
    if (backBtn && !backBtn.dataset.wiredClose) {
        backBtn.dataset.wiredClose = "true";
        backBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (vidEl) {
                vidEl.pause();
                vidEl.removeAttribute("src");
                vidEl.load();
            }
            modal.style.display = "none";
            const likeBox = document.getElementById("modalLikeBox");
            if (likeBox) delete likeBox.dataset.syncedUrl;
        });
    }
}

async function syncProfileVideoModalLike() {
    wireCloseModalArrow();

    const modal = document.getElementById("profileVideoModal");
    const vidEl = document.getElementById("modalVideoPlayer");
    const likeBox = document.getElementById("modalLikeBox");
    const countEl = document.getElementById("modalLikeCount");

    if (!modal || !vidEl || !likeBox || getComputedStyle(modal).display === "none") return;

    ensureHeartSVG(likeBox, countEl, likeBox.dataset.isLiked === "true");

    const videoUrl = vidEl.currentSrc || vidEl.src;
    if (!videoUrl || likeBox.dataset.syncedUrl === videoUrl) return;
    likeBox.dataset.syncedUrl = videoUrl;
    likeBox.dataset.isLiked = "false";

    ensureHeartSVG(likeBox, countEl, false);
    if (countEl) countEl.textContent = "0";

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
            likeBox.dataset.isLiked = "true";
            ensureHeartSVG(likeBox, countEl, true);
        }
    }

    likeBox.onclick = async (e) => {
        e.stopPropagation();
        if (!user) {
            alert("Please sign in with Google first to like creations.");
            return;
        }
        if (isLiked) {
            isLiked = false;
            likeBox.dataset.isLiked = "false";
            count = Math.max(0, count - 1);
            ensureHeartSVG(likeBox, countEl, false);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isLiked = true;
            likeBox.dataset.isLiked = "true";
            count += 1;
            ensureHeartSVG(likeBox, countEl, true);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    };
}

setInterval(syncProfileVideoModalLike, 250);