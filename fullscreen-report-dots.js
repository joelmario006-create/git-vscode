function attachFullScreenDots() {
    if (document.getElementById("retuFsDotsBtn")) return;

    const dotsBtn = document.createElement("button");
    dotsBtn.id = "retuFsDotsBtn";
    dotsBtn.type = "button";
    dotsBtn.title = "Report video";
    dotsBtn.setAttribute("aria-label", "More options / Report video");
    dotsBtn.style.cssText = [
        "position: fixed",
        "right: 22px",
        "bottom: 122px",
        "width: 44px",
        "height: 36px",
        "background: transparent",
        "border: none",
        "display: flex",
        "align-items: center",
        "justify-content: center",
        "cursor: pointer",
        "z-index: 99999",
        "padding: 0"
    ].join(";");

    dotsBtn.innerHTML = `
        <svg width="26" height="26" viewBox="0 0 24 24" fill="#ffffff" style="filter:drop-shadow(0 2px 5px rgba(0,0,0,0.9));pointer-events:none;">
            <circle cx="5" cy="12" r="2.2"></circle>
            <circle cx="12" cy="12" r="2.2"></circle>
            <circle cx="19" cy="12" r="2.2"></circle>
        </svg>
    `;

    document.body.appendChild(dotsBtn);

    dotsBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();

        const { supabaseClient } = await import("./script.js");

        const slides = Array.from(document.querySelectorAll(".retu-fs-slide, .video-slide"));
        const activeSlide =
            slides.find((s) => {
                const rect = s.getBoundingClientRect();
                return rect.top >= -100 && rect.top <= 100;
            }) || slides[0];

        const videoId = activeSlide?.dataset.videoId || activeSlide?.querySelector("video")?.dataset.videoId;
        if (!videoId) return;

        const { data: { session } } = await supabaseClient.auth.getSession();
        if (!session?.user) {
            alert("Please sign in to report a video.");
            return;
        }

        const reason = prompt("Why are you reporting this video?\n(e.g., Spam, Violence, Nudity, Harassment)");
        if (!reason || !reason.trim()) return;

        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const { count } = await supabaseClient
            .from("reports")
            .select("id", { count: "exact", head: true })
            .eq("user_id", session.user.id)
            .gte("created_at", startOfDay.toISOString());

        if ((count || 0) >= 3) {
            alert("You have reached your daily limit of 3 reports.");
            return;
        }

        const { error } = await supabaseClient.from("reports").insert({
            video_id: videoId,
            user_id: session.user.id,
            reason: reason.trim()
        });

        if (error) {
            alert("Report could not be sent: " + error.message);
        } else {
            alert("Thank you. Your report has been submitted for review.");
        }
    });
}

attachFullScreenDots();
setInterval(attachFullScreenDots, 500);