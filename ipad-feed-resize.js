function applyIpadEdgeToEdgeLayout() {
    const w = window.innerWidth;
    // Strictly target iPad / tablet screens (740px to 1180px)
    if (w < 740 || w > 1180) return;

    const rightRailWidth = 68; // Sleek right-side navy dock for [+ | Profile | Bell | •••]

    document.querySelectorAll(".video-slide").forEach((slide) => {
        slide.style.width = "100vw";
        slide.style.maxWidth = "100vw";
        slide.style.display = "flex";
        slide.style.justifyContent = "flex-start";
        slide.style.alignItems = "stretch";
        slide.style.padding = "0";
        slide.style.margin = "0";

        const card = slide.firstElementChild;
        if (card) {
            card.style.position = "relative";
            card.style.left = "0";
            card.style.margin = "0";
            card.style.width = `calc(100vw - ${rightRailWidth}px)`;
            card.style.maxWidth = `calc(100vw - ${rightRailWidth}px)`;
            card.style.height = "100dvh";
            card.style.borderRadius = "0 18px 18px 0";
            card.style.overflow = "hidden";
        }

        const vid = slide.querySelector("video");
        if (vid) {
            vid.style.width = "100%";
            vid.style.height = "100%";
            vid.style.objectFit = "cover";
            vid.style.borderRadius = "0 18px 18px 0";
        }

        // Tuck Heart & Save stack cleanly inside the bottom-right corner of the expanded video
        const actionStack = slide.querySelector(".mobile-action-stack");
        if (actionStack) {
            actionStack.style.right = "16px";
            actionStack.style.bottom = "32px";
        }
    });

    // Align the 4 right-side navigation icons ([+ | Profile | Bell | •••]) vertically inside the 68px navy rail
    const navWrap = document.getElementById("retuTopDropdownWrap") || document.querySelector(".top-right-controls");
    if (navWrap) {
        navWrap.style.position = "fixed";
        navWrap.style.right = "12px";
        navWrap.style.bottom = "26px";
        navWrap.style.top = "auto";
        navWrap.style.zIndex = "10000";
    }
}

setInterval(applyIpadEdgeToEdgeLayout, 250);
window.addEventListener("resize", applyIpadEdgeToEdgeLayout);