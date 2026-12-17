import { showUploadLimitModal } from "./upload-limit-modal.js";
import { supabaseClient } from "./script.js";

const MAX_MB = 20;
const MAX_BYTES = MAX_MB * 1024 * 1024; // 20 MB strict limit
const MAX_POSTS_PER_DAY = 3;
const BANNED_WATERMARK_KEYWORDS = [
    "tiktok", "snaptik", "ssstik", "tikmate", "musically",
    "instagram", "instasave", "reels", "igdownloader",
    "facebook", "fbdown", "fdownloader",
    "youtube", "ytshorts", "y2mate", "savefrom",
    "likee", "kwai", "snapchat", "watermark"
];

let dailyLimitReached = false;

function hasWatermarkFilename(fileName) {
    const lower = (fileName || "").toLowerCase();
    return BANNED_WATERMARK_KEYWORDS.find((kw) => lower.includes(kw)) || null;
}

async function checkDailyPostQuota(publishBtn) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    const user = session?.user;
    if (!user) return;

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count } = await supabaseClient
        .from("videos")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", twentyFourHoursAgo);

    if ((count || 0) >= MAX_POSTS_PER_DAY) {
        dailyLimitReached = true;
        if (publishBtn) {
            publishBtn.disabled = true;
            publishBtn.textContent = "Daily Limit Reached (3/3)";
            publishBtn.style.backgroundColor = "#cbd5e1";
            publishBtn.style.color = "#64748b";
            publishBtn.style.cursor = "not-allowed";
        }
    }
}

function initPostRestrictions() {
    const fileInput = document.querySelector('input[type="file"]');
    const publishBtn = document.getElementById("publishVideoBtn") || Array.from(document.querySelectorAll("button")).find((b) =>
        (b.textContent || "").toLowerCase().includes("add creation")
    );

    // Pre-check daily quota immediately so dailyLimitReached is already true before any click
    checkDailyPostQuota(publishBtn);

    // 1. Enforce 20 MB limit & block social watermark filenames immediately on file selection
    if (fileInput) {
        fileInput.addEventListener("change", async (e) => {
            if (dailyLimitReached) {
                e.stopImmediatePropagation();
                alert("Daily limit reached: you can only post up to 3 videos per day on Retu. Please try again tomorrow!");
                fileInput.value = "";
                return;
            }

            const file = fileInput.files?.[0];
            if (!file) return;

            if (file.size > MAX_BYTES) {
                e.stopImmediatePropagation();
                const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
                fileInput.value = "";
                await showUploadLimitModal(sizeMb, MAX_MB);
                return;
            }

            const matchedWatermark = hasWatermarkFilename(file.name);
            if (matchedWatermark) {
                e.stopImmediatePropagation();
                alert(`Videos downloaded from other social media platforms (${matchedWatermark}) or carrying watermarks are not allowed on Retu. Please upload your own original video.`);
                fileInput.value = "";
            }
        }, true);
    }

    // 2. Inject required Original Creator / No-Watermark pledge checkbox right above "Add Creation"
    let pledgeBox = document.getElementById("retuOriginalPledge");
    if (!pledgeBox && publishBtn && publishBtn.parentElement) {
        const label = document.createElement("label");
        label.style.cssText = [
            "display: flex",
            "align-items: flex-start",
            "gap: 8px",
            "margin: 10px 0 12px",
            "padding: 10px 12px",
            "background: rgba(15, 23, 42, 0.06)",
            "border: 1px solid rgba(15, 23, 42, 0.16)",
            "border-radius: 12px",
            "color: #0f172a",
            "font-size: 12px",
            "line-height: 1.35",
            "cursor: pointer",
            "text-align: left"
        ].join(";");

        label.innerHTML = `
            <input type="checkbox" id="retuOriginalPledge" style="margin-top: 2px; accent-color: #007AFF; cursor: pointer;">
            <span>I confirm this video was made by me and contains <strong>no TikTok, Instagram, Facebook, or social media watermarks</strong>.</span>
        `;
        publishBtn.parentElement.insertBefore(label, publishBtn);
        pledgeBox = label.querySelector("#retuOriginalPledge");
    }

    // 3. Synchronous capture-phase blocker (runs BEFORE post.js with zero await delay)
    document.addEventListener("click", (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;
        const txt = (btn.textContent || "").toLowerCase();
        if (btn.id !== "publishVideoBtn" && !txt.includes("add creation") && !txt.includes("daily limit reached")) return;

        if (dailyLimitReached) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            alert("Daily limit reached: you can only post up to 3 videos per day on Retu. Please try again tomorrow!");
            return;
        }

        const file = fileInput?.files?.[0];
        if (file) {
            if (file.size > MAX_BYTES) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
                showUploadLimitModal(sizeMb, MAX_MB);
                return;
            }
            const wm = hasWatermarkFilename(file.name);
            if (wm) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                alert("Videos with social media watermarks or reposted from other apps are not allowed.");
                return;
            }
        }

        if (pledgeBox && !pledgeBox.checked) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            alert("Please check the box confirming this video was made by you and contains no social media watermarks.");
        }
    }, true);
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPostRestrictions);
} else {
    initPostRestrictions();
}