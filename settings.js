const ACCENTS = [
    ["gold", "Sunflower"],
    ["crimson", "Berry"],
    ["emerald", "Meadow"],
    ["royal", "Sky"]
];

function applyAccent(name) {
    if (name === "gold") {
        document.documentElement.removeAttribute("data-accent");
    } else {
        document.documentElement.setAttribute("data-accent", name);
    }

    try {
        localStorage.setItem("accent", name);
    } catch (error) {
        return;
    }
}

function chooseTheme(theme) {
    applyTheme(theme);

    try {
        localStorage.setItem("theme", theme);
    } catch (error) {
        return;
    }
}

function markThemeChoices() {
    const theme = document.documentElement.getAttribute("data-theme");
    const accent = document.documentElement.getAttribute("data-accent") || "gold";

    document.querySelectorAll("[data-theme-set]").forEach(function (button) {
        button.classList.toggle("on", button.dataset.themeSet === theme);
    });

    document.querySelectorAll("[data-accent-set]").forEach(function (button) {
        button.classList.toggle("on", button.dataset.accentSet === accent);
    });
}

let savedAccent = null;
try {
    savedAccent = localStorage.getItem("accent");
} catch (error) {
    savedAccent = null;
}
if (savedAccent) {
    applyAccent(savedAccent);
}

async function renderSettings() {
    const content = document.getElementById("main-content");
    const { data } = await supabaseClient.auth.getUser();
    const email = data && data.user ? data.user.email : "";

    content.innerHTML = `
        <h2>Settings</h2>
        <p>Manage your account and how the portal looks.</p>

        <div class="settings-card">
            <h3>Account</h3>
            <form id="name-form">
                <label>Email <input type="text" value="${safe(email)}" disabled></label>
                <label>Full name <input type="text" id="set-name" value="${safe(currentProfile.full_name)}" required></label>
                <button type="submit">Save name</button>
            </form>
            <p id="name-status" class="status"></p>
        </div>

        <div class="settings-card">
            <h3>Password</h3>
            <form id="password-form">
                <input type="password" id="set-pass" placeholder="New password" minlength="8" required>
                <input type="password" id="set-pass2" placeholder="Confirm new password" minlength="8" required>
                <button type="submit">Change password</button>
            </form>
            <p id="pass-status" class="status"></p>
        </div>

        <div class="settings-card">
            <h3>Theme</h3>
            <div class="row">
                <button type="button" class="choice" data-theme-set="light">Light mode</button>
                <button type="button" class="choice" data-theme-set="dark">Dark mode</button>
            </div>
            <h3 style="margin-top:18px">Accent color</h3>
            <div class="row">
                ${ACCENTS.map(function (a) {
                    return `<button type="button" class="choice" data-accent-set="${a[0]}"><span class="swatch ${a[0]}"></span>${a[1]}</button>`;
                }).join("")}
            </div>
        </div>

        <div class="settings-card">
            <h3>Session</h3>
            <button type="button" id="settings-logout">Log out</button>
        </div>
    `;

    document.getElementById("name-form").addEventListener("submit", saveName);
    document.getElementById("password-form").addEventListener("submit", savePassword);

    document.getElementById("settings-logout").addEventListener("click", function () {
        document.getElementById("logout-button").click();
    });

    document.querySelectorAll("[data-theme-set]").forEach(function (button) {
        button.addEventListener("click", function () {
            chooseTheme(button.dataset.themeSet);
            markThemeChoices();
        });
    });

    document.querySelectorAll("[data-accent-set]").forEach(function (button) {
        button.addEventListener("click", function () {
            applyAccent(button.dataset.accentSet);
            markThemeChoices();
        });
    });

    markThemeChoices();
}

async function saveName(event) {
    event.preventDefault();

    const name = field("set-name");

    const { error } = await supabaseClient
        .from("profiles")
        .update({ full_name: name })
        .eq("id", currentUserId);

    if (error) {
        showStatus("name-status", "Could not save your name. Please try again.", true);
        return;
    }

    currentProfile.full_name = name;
    fillUserChip(currentProfile);
    showStatus("name-status", "Name updated.", false);
}

async function savePassword(event) {
    event.preventDefault();

    const first = document.getElementById("set-pass").value;
    const second = document.getElementById("set-pass2").value;

    if (first !== second) {
        showStatus("pass-status", "The two passwords do not match.", true);
        return;
    }

    const { error } = await supabaseClient.auth.updateUser({ password: first });

    if (error) {
        showStatus("pass-status", error.message, true);
        return;
    }

    document.getElementById("password-form").reset();
    showStatus("pass-status", "Password changed.", false);
}