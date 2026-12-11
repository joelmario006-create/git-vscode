function polishPostPage() {
    // 1. Hide the "Long form videos (1-2 minutes) Coming soon" card & switcher
    document.querySelectorAll("div, section, label").forEach((el) => {
        if (
            el.children.length > 0 &&
            el.textContent.includes("Long form videos (1-2 minutes)") &&
            el.offsetHeight < 140
        ) {
            el.style.display = "none";
        }
    });

    // 2. Remove the Speaker button & the (!) warning circle icon from the Community Guidelines banner
    document.querySelectorAll("div, section").forEach((banner) => {
        if (
            banner.children.length > 0 &&
            banner.textContent.includes("Please follow our strict Community Guidelines") &&
            banner.offsetHeight < 180
        ) {
            // Hide Speaker button/label on the right
            banner.querySelectorAll("button, span, div, svg").forEach((child) => {
                if (child.textContent && child.textContent.trim().startsWith("Speaker") && child !== banner) {
                    child.style.display = "none";
                }
            });

            // Hide the circular (!) icon on the left
            const firstChild = banner.firstElementChild;
            if (firstChild && firstChild.textContent.trim() === "!") {
                firstChild.style.display = "none";
            }

            // Center the remaining Community Guidelines text cleanly
            banner.style.justifyContent = "center";
            banner.style.textAlign = "center";
        }
    });

    // 3. Keep the originality confirmation checkbox permanently checked in localStorage
    const checkboxes = Array.from(document.querySelectorAll('input[type="checkbox"]'));
    const confirmBox =
        checkboxes.find((cb) => {
            const wrapper = cb.closest("div, label, section");
            return wrapper && wrapper.textContent.includes("I confirm this video was made by me");
        }) || checkboxes[0];

    if (confirmBox && !confirmBox.dataset.permanentWired) {
        confirmBox.dataset.permanentWired = "true";

        if (localStorage.getItem("retuOriginalityConfirmed") === "true") {
            confirmBox.checked = true;
            confirmBox.dispatchEvent(new Event("change", { bubbles: true }));
        }

        confirmBox.addEventListener("change", () => {
            if (confirmBox.checked) {
                localStorage.setItem("retuOriginalityConfirmed", "true");
            } else {
                localStorage.removeItem("retuOriginalityConfirmed");
            }
        });
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", polishPostPage);
} else {
    polishPostPage();
}
setTimeout(polishPostPage, 300);