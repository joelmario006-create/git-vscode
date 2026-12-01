const UPCOMING_UPDATES = [
    {
        tag: "COMING SOON",
        title: "1–2 Minute Videos",
        description: "Extended video uploads so Caribbean creators can share deeper stories, skits, and full moments."
    },
    {
        tag: "IN PROGRESS",
        title: "Full-Screen Feed Mode",
        description: "Expand the video stage across the screen with one tap while keeping your profile and creation tools right at hand."
    }
];

function renderUpcomingUpdates() {
    const container = document.getElementById("upcomingUpdatesScrollBody");
    if (!container) return;

    container.innerHTML = UPCOMING_UPDATES.map((item) => `
        <div style="background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 14px; padding: 14px 16px; margin-bottom: 14px;">
            <div style="font-size: 12px; font-weight: 700; color: #38bdf8; margin-bottom: 4px;">${item.tag}</div>
            <h3 style="margin: 0 0 6px; font-size: 15.5px; font-weight: 700; color: #ffffff;">${item.title}</h3>
            <p style="margin: 0; font-size: 13.5px; line-height: 1.45; color: #cbd5e1;">${item.description}</p>
        </div>
    `).join("");
}

renderUpcomingUpdates();