import { supabaseClient } from "./script.js";

async function getCurrentUser() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    return session?.user || null;
}

async function attachFollowPill(slide) {
    if (slide.dataset.followWired === "true") return;
    slide.dataset.followWired = "true";

    const creatorLink = slide.querySelector('a[href*="user-page.html"]');
    if (!creatorLink) return;

    const rawHref = creatorLink.getAttribute("href") || "";
    const creatorId = rawHref.includes("id=") ? rawHref.split("id=")[1].split("&")[0] : null;
    if (!creatorId) return;

    const user = await getCurrentUser();
    // Hide Follow button on your own videos; show only to visitors & other accounts
    if (user && user.id === creatorId) return;

    // Wrap creator link + frosted Follow pill side-by-side
    const rowWrap = document.createElement("div");
    rowWrap.style.cssText = "display: inline-flex; align-items: center; gap: 10px; margin-bottom: 6px; flex-wrap: nowrap;";
    creatorLink.style.marginBottom = "0";
    creatorLink.parentNode.insertBefore(rowWrap, creatorLink);
    rowWrap.appendChild(creatorLink);

    const followBtn = document.createElement("button");
    followBtn.type = "button";
    followBtn.className = "feed-follow-pill-btn";
    followBtn.style.cssText = "display: inline-flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; background: rgba(255, 255, 255, 0.16); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.25); color: #ffffff; border-radius: 10px; padding: 4px 12px; font-size: 12px; font-weight: 700; cursor: pointer; line-height: 1.1; box-shadow: 0 2px 8px rgba(0,0,0,0.45);";
    followBtn.innerHTML = `
        <span class="follow-plus-badge" style="width: 12px; height: 12px; border-radius: 3px; background: #ffffff; color: #04102b; font-size: 10px; font-weight: 900; display: inline-flex; align-items: center; justify-content: center; line-height: 1;">+</span>
        <span class="follow-pill-text">Follow</span>
    `;
    rowWrap.appendChild(followBtn);

    let isFollowing = false;

    function updatePillUI() {
        const badge = followBtn.querySelector(".follow-plus-badge");
        const label = followBtn.querySelector(".follow-pill-text");
        if (isFollowing) {
            badge.style.display = "none";
            label.textContent = "Following";
            followBtn.style.background = "rgba(255, 255, 255, 0.08)";
            followBtn.style.padding = "6px 12px";
        } else {
            badge.style.display = "inline-flex";
            label.textContent = "Follow";
            followBtn.style.background = "rgba(255, 255, 255, 0.16)";
            followBtn.style.padding = "4px 12px";
        }
    }

    if (user) {
        const { data: existing } = await supabaseClient
            .from("follows")
            .select("id")
            .eq("follower_id", user.id)
            .eq("following_id", creatorId)
            .maybeSingle();

        if (existing) {
            isFollowing = true;
            updatePillUI();
        }
    }

    followBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const activeUser = await getCurrentUser();
        if (!activeUser) {
            alert("Please sign in with Google first to follow creators.");
            return;
        }
        if (isFollowing) {
            isFollowing = false;
            updatePillUI();
            await supabaseClient.from("follows").delete().eq("follower_id", activeUser.id).eq("following_id", creatorId);
        } else {
            isFollowing = true;
            updatePillUI();
            await supabaseClient.from("follows").insert({ follower_id: activeUser.id, following_id: creatorId });
        }
    });
}

setInterval(() => {
    document.querySelectorAll(".video-slide").forEach(attachFollowPill);
}, 300);