const PAGE_TITLES = {
    dashboard: "Dashboard",
    announcements: "Announcements",
    classes: "Classes",
    students: "Student Accounts",
    calendar: "Event Calendar",
    schedules: "Class Schedules",
    changes: "Schedule Changes",
    exams: "Exam Rooms",
    rooms: "Room Availability",
    map: "Campus Map",
tutoring: "Tutoring",
    "lost-and-found": "Lost and Found",
    reports: "Reports and Suggestions",
    survey: "Evaluation Survey",
    settings: "Settings"
};

const PAGE_RENDERERS = {
    dashboard: function () { renderDashboard(); },
    announcements: function () { renderAnnouncements(); },
    classes: function () { renderClasses(); },
    students: function () { renderStudents(); },
    calendar: function () { renderCalendar(); },
    schedules: function () { renderSchedules(); },
    changes: function () { renderChanges(); },
    exams: function () { renderExams(); },
    rooms: function () { renderRooms(); },
    map: function () { renderMap(); },
tutoring: function () { renderTutoring(); },
    "lost-and-found": function () { renderLostFound(); },
    reports: function () { renderReports(); },
    survey: function () { renderSurvey(); },
    settings: function () { renderSettings(); }
};

let currentPage = "";

function showPage(page) {
    if (!PAGE_RENDERERS[page]) {
        return;
    }

    currentPage = page;

    document.querySelectorAll("[data-page]").forEach(function (button) {
        const on = button.dataset.page === page;
        button.classList.toggle("active", on);
        if (on) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });

    document.getElementById("topbar-page").textContent = PAGE_TITLES[page];
    document.title = PAGE_TITLES[page] + " · EduCentral";
    window.scrollTo(0, 0);

    PAGE_RENDERERS[page]();
}

function greetingWord() {
    const hour = new Date().getHours();
    if (hour < 12) {
        return "Good morning";
    }
    if (hour < 18) {
        return "Good afternoon";
    }
    return "Good evening";
}

function firstName(name) {
    return String(name || "").trim().split(/\s+/)[0] || "there";
}

function renderDashboard() {
    const content = document.getElementById("main-content");
    const teacher = currentRole === "teacher";
    const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

    content.innerHTML = `
        <section class="hero">
            <div class="hero-copy">
                <span class="pill-tag">${safe(today)}</span>
                <h2 class="hero-title">${greetingWord()}, ${safe(firstName(currentProfile && currentProfile.full_name))}!</h2>
                <p>${teacher
                    ? "Here is what is happening in your classes and around campus today."
                    : "Here is your day at a glance. Stay on top of classes, tasks and school news."}</p>
            </div>
            <svg class="hero-art" viewBox="0 0 220 140" aria-hidden="true">
                <!-- Sun (light mode) -->
                <g class="ha-sun-shape">
                    <circle class="ha-sun" cx="176" cy="34" r="14"/>
                    <g class="ha-sun-rays" stroke-linecap="round">
                        <line x1="176" y1="14" x2="176" y2="9"/>
                        <line x1="176" y1="54" x2="176" y2="59"/>
                        <line x1="156" y1="34" x2="151" y2="34"/>
                        <line x1="196" y1="34" x2="201" y2="34"/>
                        <line x1="162" y1="20" x2="158" y2="16"/>
                        <line x1="190" y1="48" x2="194" y2="52"/>
                        <line x1="190" y1="20" x2="194" y2="16"/>
                        <line x1="162" y1="48" x2="158" y2="52"/>
                    </g>
                </g>
                <!-- Moon (dark mode) -->
                <path class="ha-moon-shape" d="M188 20 A20 20 0 1 0 188 48 A13 13 0 1 1 188 20Z"/>
                <g class="fm-balloon"><path class="ha-bal" d="M60 20c14 0 17 12 14 19-3 8-9 12-11 15h-6c-2-3-8-7-11-15-3-7 0-19 14-19Z"/><path class="ha-bal-s" d="M60 20c5 0 6 13 5 20-1 7-3 11-3 14h-4c0-3-2-7-3-14-1-7 0-20 5-20Z"/><rect class="ha-basket" x="57" y="57" width="6" height="5" rx="1"/></g>
                <path class="ha-hill2" d="M0 104c40-22 90-24 130-10s70 6 90-6v52H0Z"/>
                <path class="ha-hill1" d="M0 118c50-14 100-10 140 2s60 8 80 0v20H0Z"/>
                <g class="ha-tree"><path d="M30 86l10 22H20Z"/><path d="M190 90l9 18h-18Z"/><path d="M160 98l8 16h-16Z"/></g>
            </svg>
        </section>

        <div class="stat-grid">
            <button type="button" class="stat-tile tone-blue" data-goto="schedules">
                <svg class="ico"><use href="#i-clock"/></svg>
                <strong id="stat-classes">–</strong>
                <span>Classes today</span>
            </button>
            <button type="button" class="stat-tile tone-sun" data-goto="dashboard-todo">
                <svg class="ico"><use href="#i-check"/></svg>
                <strong id="stat-tasks">–</strong>
                <span>Tasks left</span>
            </button>
            <button type="button" class="stat-tile tone-green" data-goto="calendar">
                <svg class="ico"><use href="#i-calendar"/></svg>
                <strong id="stat-events">–</strong>
                <span>Upcoming events</span>
            </button>
            <button type="button" class="stat-tile tone-red" data-goto="announcements">
                <svg class="ico"><use href="#i-news"/></svg>
                <strong id="stat-news">–</strong>
                <span>News this week</span>
            </button>
        </div>

        <div class="quick-row">
            <button type="button" class="quick" data-goto="map"><svg class="ico"><use href="#i-map"/></svg>Campus map</button>
            <button type="button" class="quick" data-goto="rooms"><svg class="ico"><use href="#i-door"/></svg>Find a free room</button>
            <button type="button" class="quick" data-goto="tutoring"><svg class="ico"><use href="#i-cap"/></svg>Tutoring</button>
            <button type="button" class="quick" data-goto="lost-and-found"><svg class="ico"><use href="#i-search"/></svg>Lost and found</button>
            <button type="button" class="quick" data-goto="reports"><svg class="ico"><use href="#i-flag"/></svg>Send a report</button>
        </div>

        <div class="dash-grid">
            <section class="panel span-2">
                <div class="panel-head">
                    <h3>Today's classes</h3>
                    <button type="button" class="ghost" data-goto="schedules">Full schedule</button>
                </div>
                <div id="dash-schedule"><p class="empty">Loading...</p></div>
            </section>

            <section class="panel todo-app" id="dashboard-todo">
                <div class="panel-head">
                    <h3>To-Do List</h3>
                </div>
                <div class="todo-input">
                    <input type="text" id="input-box" placeholder="Add a new task" aria-label="New task">
                    <button id="add-button">Add</button>
                </div>
                <ul id="list-container"></ul>
                <p class="hint todo-hint">Tap a task to tick it off. Tasks are saved on this device.</p>
            </section>

            <section class="panel span-2">
                <div class="panel-head">
                    <h3>Latest announcements</h3>
                    <button type="button" class="ghost" data-goto="announcements">See all</button>
                </div>
                <div id="dash-announcements"><p class="empty">Loading...</p></div>
            </section>

            <section class="panel">
                <div class="panel-head">
                    <h3>Upcoming events</h3>
                    <button type="button" class="ghost" data-goto="calendar">Calendar</button>
                </div>
                <div id="dash-events"><p class="empty">Loading...</p></div>
            </section>
        </div>
    `;

    const inputBox = document.getElementById("input-box");
    const listContainer = document.getElementById("list-container");
    const addButton = document.getElementById("add-button");

    loadTodaySchedule("dash-schedule");
    loadAnnouncements("dash-announcements", 3, false);
    loadUpcomingEvents("dash-events");
    loadDashboardStats();

    loadTodos().forEach(function (item) {
        addTodoItem(listContainer, item.text, item.done);
    });
    updateTaskStat();

    function addFromInput() {
        const text = inputBox.value.trim();

        if (text === "") {
            inputBox.focus();
            inputBox.classList.add("shake");
            setTimeout(function () { inputBox.classList.remove("shake"); }, 400);
            return;
        }

        addTodoItem(listContainer, text, false);
        inputBox.value = "";
        saveTodos();
    }

    addButton.addEventListener("click", addFromInput);

    inputBox.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
            addFromInput();
        }
    });

    listContainer.addEventListener("click", function (e) {
        if (e.target.tagName === "LI") {
            e.target.classList.toggle("checked");
            saveTodos();
        }

        if (e.target.tagName === "SPAN") {
            e.target.parentElement.remove();
            saveTodos();
        }
    });
}

async function loadDashboardStats() {
    const todayIso = new Date().toLocaleDateString("en-CA");
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const day = WEEKDAYS[new Date().getDay()];

    const results = await Promise.all([
        supabaseClient.from("schedules").select("id", { count: "exact", head: true }).eq("day", day),
        supabaseClient.from("events").select("id", { count: "exact", head: true }).gte("event_date", todayIso),
        supabaseClient.from("announcements").select("id", { count: "exact", head: true }).gte("created_at", weekAgo)
    ]);

    const targets = ["stat-classes", "stat-events", "stat-news"];

    results.forEach(function (result, index) {
        const element = document.getElementById(targets[index]);
        if (element) {
            element.textContent = result.error ? "–" : String(result.count || 0);
        }
    });
}

function updateTaskStat() {
    const element = document.getElementById("stat-tasks");
    if (!element) {
        return;
    }
    const left = document.querySelectorAll("#list-container li:not(.checked)").length;
    element.textContent = String(left);
}

document.addEventListener("click", function (event) {
    const target = event.target.closest("[data-goto]");

    if (!target) {
        return;
    }

    const page = target.dataset.goto;

    if (page === "dashboard-todo") {
        const box = document.getElementById("input-box");
        if (box) {
            box.scrollIntoView({ behavior: "smooth", block: "center" });
            box.focus({ preventScroll: true });
        }
        return;
    }

    showPage(page);
});

function todoKey() {
    return "todo-" + currentUserId;
}

function loadTodos() {
    try {
        return JSON.parse(localStorage.getItem(todoKey())) || [];
    } catch (error) {
        return [];
    }
}

function saveTodos() {
    const items = Array.from(document.querySelectorAll("#list-container li")).map(function (li) {
        return { text: li.firstChild.textContent, done: li.classList.contains("checked") };
    });

    updateTaskStat();

    try {
        localStorage.setItem(todoKey(), JSON.stringify(items));
    } catch (error) {
        return;
    }
}

function addTodoItem(listContainer, text, done) {
    const li = document.createElement("li");
    li.appendChild(document.createTextNode(text));

    if (done) {
        li.classList.add("checked");
    }

    const span = document.createElement("span");
    span.textContent = "×";
    span.setAttribute("aria-label", "Delete task");

    li.appendChild(span);
    listContainer.appendChild(li);
}

const SUPABASE_URL = "https://ucgfplbnhnjkpdowjagf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_J9qFoCii3HEl25i-1BJN3Q_sEKZC-qe";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

let selectedRole = "";
let currentRole = "";
let currentUserId = "";
let currentProfile = null;

function selectRole(role) {
    selectedRole = role;

    document.getElementById("role-screen").hidden = true;
    document.getElementById("login-screen").hidden = false;

    document.getElementById("login-title").textContent =
        role === "teacher" ? "Teacher Login" : "Student Login";

    document.getElementById("login-message").textContent = "";
    document.getElementById("email").focus();
}

function backToRoles() {
    document.getElementById("login-screen").hidden = true;
    document.getElementById("role-screen").hidden = false;

    document.getElementById("login-message").textContent = "";
    document.getElementById("login-form").reset();

    selectedRole = "";
}

function fillUserChip(profile) {
    const name = profile.full_name || "Member";
    const initials = name.trim().split(/\s+/).slice(0, 2).map(function (part) {
        return part.charAt(0).toUpperCase();
    }).join("") || "?";

    document.getElementById("user-avatar").textContent = initials;
    document.getElementById("user-name").textContent = name;
    document.getElementById("user-role").textContent =
        profile.role === "teacher" ? "Teacher" : ("Student" + (profile.section ? " · " + profile.section : ""));
}

document.getElementById("login-form").addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("login-message");
    const submit = event.target.querySelector("button[type='submit']");

    message.textContent = "";
    submit.disabled = true;
    submit.textContent = "Checking your account...";

    function finish(text) {
        submit.disabled = false;
        submit.textContent = "Log In";
        message.textContent = text || "";
    }

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        finish("Login failed. Please check your email and password.");
        return;
    }

    const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("full_name, role, section")
        .eq("id", data.user.id)
        .single();

    if (profileError || !profile) {
        await supabaseClient.auth.signOut();
        finish("Your school profile could not be found. Please contact your administrator.");
        return;
    }

    if (profile.role !== selectedRole) {
        await supabaseClient.auth.signOut();
        finish("This account does not belong to the selected portal.");
        return;
    }

    finish("");

    document.getElementById("welcome").hidden = true;
    document.getElementById("portal").hidden = false;

    currentRole = profile.role;
    currentUserId = data.user.id;
    currentProfile = profile;

    document.querySelectorAll('[data-role="teacher"]').forEach(function (button) {
        button.hidden = currentRole !== "teacher";
    });

    fillUserChip(profile);
    showPage("dashboard");
});

function escapeText(value) {
    const element = document.createElement("span");
    element.textContent = value || "Member";
    return element.innerHTML;
}

document.getElementById("logout-button").addEventListener("click", async function () {
    try {
        await supabaseClient.auth.signOut();
    } catch (error) {
        console.error(error);
    }

    currentRole = "";
    currentProfile = null;
    currentUserId = "";
    selectedRole = "";
    currentPage = "";

    document.getElementById("portal").hidden = true;
    document.getElementById("welcome").hidden = false;
    document.getElementById("login-screen").hidden = true;
    document.getElementById("role-screen").hidden = false;

    document.getElementById("login-form").reset();
    document.getElementById("login-message").textContent = "";
    document.title = "EduCentral";

    document.getElementById("main-content").innerHTML = `<h2>Dashboard</h2>`;
});

const themeToggle = document.getElementById("theme-toggle");

function applyTheme(theme) {
    const dark = theme === "dark";
    document.documentElement.setAttribute("data-theme", theme);
    themeToggle.querySelector(".theme-text").textContent = dark ? "Light mode" : "Dark mode";
    themeToggle.setAttribute("aria-pressed", String(dark));
    themeToggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
        meta.setAttribute("content", dark ? "#10241a" : "#2f8a57");
    }
}

let savedTheme = null;
try {
    savedTheme = localStorage.getItem("theme");
} catch (error) {
    savedTheme = null;
}

applyTheme(
    savedTheme ||
    (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
);

themeToggle.addEventListener("click", function () {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    if (typeof markThemeChoices === "function") {
        markThemeChoices();
    }
    try {
        localStorage.setItem("theme", next);
    } catch (error) {
        return;
    }
});
