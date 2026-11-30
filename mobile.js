const portalBox = document.getElementById("portal");
const menuButton = document.getElementById("menu-toggle");
const menuOverlay = document.getElementById("menu-overlay");
const moreButton = document.getElementById("tab-more");

function setMenu(open) {
    portalBox.classList.toggle("menu-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    moreButton.classList.toggle("active", open);
    moreButton.setAttribute("aria-expanded", String(open));
}

menuButton.addEventListener("click", function () {
    setMenu(!portalBox.classList.contains("menu-open"));
});

moreButton.addEventListener("click", function () {
    setMenu(!portalBox.classList.contains("menu-open"));
});

menuOverlay.addEventListener("click", function () {
    setMenu(false);
});

document.querySelector("aside").addEventListener("click", function (event) {
    if (event.target.closest("button")) {
        setMenu(false);
    }
});

document.querySelector(".tabbar").addEventListener("click", function (event) {
    if (event.target.closest("[data-page]")) {
        setMenu(false);
    }
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        setMenu(false);
    }
});

window.addEventListener("resize", function () {
    if (window.innerWidth > 760) {
        setMenu(false);
    }
});
