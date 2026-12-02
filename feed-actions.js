import { supabaseClient } from "./script.js";

function setHeartNeonState(likeSvg, isLiked) {
    if (!likeSvg) return;
    if (isLiked) {
        likeSvg.setAttribute("fill", "#ffffff");
        likeSvg.setAttribute("stroke", "#ffffff");
        likeSvg.style.filter = "drop-shadow(0 0 6px #ffffff) drop-shadow(0 0 14px rgba(255, 255, 255, 0.95))";
    } else {
        likeSvg.setAttribute("fill", "none");
        likeSvg.setAttribute("stroke", "#9ca3af");
        likeSvg.style.filter = "drop-shadow(0 2px 6px rgba(0,0,0,0.85))";
    }
}

async function getCurrentUser() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    return session?.user || null;
}

function enhanceSlide(slide) {
    if (slide.dataset.enhanced === "true") return;
    slide.dataset.enhanced = "true";

    const card = slide.firstElementChild;
    const vidEl = slide.querySelector("video");
    const likeBtn = slide.querySelector(".feed-like-btn");
    const likeSvg = likeBtn?.querySelector("svg");
    const likeCountEl = slide.querySelector(".like-count");
    const saveBtn = slide.querySelector(".feed-save-btn");
    const saveSvg = saveBtn?.querySelector("svg");
    const saveLabel = slide.querySelector(".save-label");

    const videoId = likeBtn?.dataset.videoId;
    if (!card || !vidEl || !videoId) return;

    // 1. Shift Like + Save stack down & set default gray heart (#9ca3af)
    const actionStack = saveBtn.parentElement;
    actionStack.style.bottom = "48px";
    actionStack.style.gap = "16px";
    setHeartNeonState(likeSvg, false);

    // 2. Keep ONLY ONE clean horizontal 3-dots (•••) at the bottom of the stack
    actionStack.querySelectorAll(".feed-more-dots-wrap, .feed-more-dots-btn").forEach((el) => {
        const wrapper = el.closest(".feed-more-dots-wrap") || el.parentElement;
        if (wrapper && wrapper.parentElement === actionStack) {
            wrapper.remove();
        } else if (el.parentElement === actionStack) {
            el.remove();
        }
    });

    const moreWrap = document.createElement("div");
    moreWrap.className = "feed-more-dots-wrap";
    moreWrap.style.cssText = "position: relative; display: flex; flex-direction: column; align-items: center;";
    moreWrap.innerHTML = `
        <button type="button" class="feed-more-dots-btn" title="More" style="background: transparent; border: none; color: #ffffff; display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 2px;">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="#ffffff" style="filter: drop-shadow(0 2px 6px rgba(0,0,0,0.85));">
                <circle cx="5" cy="12" r="2.1"/>
                <circle cx="12" cy="12" r="2.1"/>
                <circle cx="19" cy="12" r="2.1"/>
            </svg>
        </button>
        <div class="feed-more-menu" style="display: none; position: absolute; right: 36px; bottom: 0; min-width: 130px; background: rgba(4, 16, 43, 0.96); border: 1px solid rgba(255, 255, 255, 0.22); border-radius: 12px; padding: 6px; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.85); z-index: 25;">
            <button type="button" class="feed-report-btn" style="width: 100%; background: transparent; border: none; color: #ffffff; padding: 8px 10px; border-radius: 8px; display: flex; align-items: center; gap: 9px; font-size: 13px; font-weight: 700; cursor: pointer; text-align: left;">
                <svg class="report-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
                    <line x1="4" y1="22" x2="4" y2="15"></line>
                </svg>
                <span class="report-label">Report</span>
            </button>
        </div>
    `;
    actionStack.appendChild(moreWrap);

    // 3. Add Bottom Double-Tap Bar (Pause/Play + ↺ 4s Rewind)
    const bottomBar = document.createElement("div");
    bottomBar.style.cssText = "display: none; position: absolute; left: 14px; right: 14px; bottom: 10px; align-items: center; gap: 10px; z-index: 15;";
    bottomBar.innerHTML = `
        <button type="button" class="dbl-play-pause-btn" title="Pause / Play" style="background: rgba(4, 16, 43, 0.88); border: 1.5px solid rgba(255, 255, 255, 0.85); color: #ffffff; border-radius: 999px; width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;">
            <span class="dbl-play-icon" style="font-size: 12px; font-weight: 900; line-height: 1;">❚❚</span>
        </button>
        <button type="button" class="dbl-rewind-4s-btn" title="Skip back 4 seconds" style="background: rgba(4, 16, 43, 0.88); border: 1.5px solid rgba(255, 255, 255, 0.85); color: #ffffff; border-radius: 999px; padding: 5px 12px; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;">
            ↺ 4s
        </button>
    `;
    card.appendChild(bottomBar);

    const moreDotsBtn = moreWrap.querySelector(".feed-more-dots-btn");
    const moreMenu = moreWrap.querySelector(".feed-more-menu");
    const reportBtn = moreWrap.querySelector(".feed-report-btn");
    const reportIcon = moreWrap.querySelector(".report-icon");
    const reportLabel = moreWrap.querySelector(".report-label");
    const playPauseBtn = bottomBar.querySelector(".dbl-play-pause-btn");
    const playIcon = bottomBar.querySelector(".dbl-play-icon");
    const rewindBtn = bottomBar.querySelector(".dbl-rewind-4s-btn");

    let hideTimer = null;
    function showBottomBar() {
        playIcon.textContent = vidEl.paused ? "▶" : "❚❚";
        bottomBar.style.display = "flex";
        clearTimeout(hideTimer);
        if (!vidEl.paused) {
            hideTimer = setTimeout(() => { bottomBar.style.display = "none"; }, 2500);
        }
    }

    vidEl.addEventListener("click", () => { moreMenu.style.display = "none"; });
    vidEl.addEventListener("dblclick", (e) => { e.stopPropagation(); showBottomBar(); });
    rewindBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        vidEl.currentTime = Math.max(0, vidEl.currentTime - 4);
        showBottomBar();
    });
    playPauseBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (vidEl.paused) { vidEl.muted = false; vidEl.play(); } else { vidEl.pause(); }
        showBottomBar();
    });

    moreDotsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        moreMenu.style.display = (moreMenu.style.display === "block") ? "none" : "block";
    });

    let count = 0;
    let isLiked = false;
    let isSaved = false;
    let isReported = false;

    // 4. Attach click handlers IMMEDIATELY (before async DB fetch)
    likeBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const user = await getCurrentUser();
        if (!user) { alert("Please sign in with Google first to like creations."); return; }

        if (isLiked) {
            isLiked = false;
            count = Math.max(0, count - 1);
            setHeartNeonState(likeSvg, false);
            likeCountEl.textContent = count;
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isLiked = true;
            count += 1;
            setHeartNeonState(likeSvg, true);
            likeCountEl.textContent = count;
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    });

    saveBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const user = await getCurrentUser();
        if (!user) { alert("Please sign in with Google first to save creations."); return; }

        if (isSaved) {
            isSaved = false;
            saveBtn.style.color = "#ffffff";
            saveSvg.setAttribute("stroke", "#ffffff");
            saveLabel.textContent = "Save";
            await supabaseClient.from("saves").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isSaved = true;
            saveBtn.style.color = "#38bdf8";
            saveSvg.setAttribute("stroke", "#38bdf8");
            saveLabel.textContent = "Saved";
            await supabaseClient.from("saves").insert({ user_id: user.id, video_id: videoId });
        }
    });

    reportBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const user = await getCurrentUser();
        if (!user) { alert("Please sign in with Google first to report content."); return; }

        if (!isReported) {
            isReported = true;
            reportBtn.style.color = "#f59e0b";
            reportIcon.setAttribute("fill", "#f59e0b");
            reportIcon.setAttribute("stroke", "#f59e0b");
            reportLabel.textContent = "Reported";
            await supabaseClient.from("reports").insert({
                user_id: user.id,
                video_id: videoId,
                reason: "Community Guidelines violation"
            });
        }
        setTimeout(() => { moreMenu.style.display = "none"; }, 400);
    });

    // 5. Load initial counts & user states in background
    (async () => {
        const { count: initialLikes } = await supabaseClient
            .from("likes")
            .select("*", { count: "exact", head: true })
            .eq("video_id", videoId);

        count = initialLikes || 0;
        likeCountEl.textContent = count;

        const user = await getCurrentUser();
        if (!user) return;

        const [likedRes, savedRes, reportedRes] = await Promise.all([
            supabaseClient.from("likes").select("id").eq("user_id", user.id).eq("video_id", videoId).maybeSingle(),
            supabaseClient.from("saves").select("id").eq("user_id", user.id).eq("video_id", videoId).maybeSingle(),
            supabaseClient.from("reports").select("id").eq("user_id", user.id).eq("video_id", videoId).maybeSingle()
        ]);

        isLiked = Boolean(likedRes.data);
        isSaved = Boolean(savedRes.data);
        isReported = Boolean(reportedRes.data);

        setHeartNeonState(likeSvg, isLiked);
        saveBtn.style.color = isSaved ? "#38bdf8" : "#ffffff";
        saveSvg.setAttribute("stroke", isSaved ? "#38bdf8" : "#ffffff");
        saveLabel.textContent = isSaved ? "Saved" : "Save";

        if (isReported) {
            reportBtn.style.color = "#f59e0b";
            reportIcon.setAttribute("fill", "#f59e0b");
            reportIcon.setAttribute("stroke", "#f59e0b");
            reportLabel.textContent = "Reported";
        }
    })();
}