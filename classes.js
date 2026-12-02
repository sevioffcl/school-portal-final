const ATTENDANCE_STATUS = ["Present", "Late", "Absent", "Excused"];
const CLASS_TONES = 5;
const CLASS_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

let classCache = [];
let classMemberships = {};
let classQuery = "";
let classFilter = "all";
let classSort = "newest";

let openClass = null;
let classAccess = null;
let classSection = "overview";
let classTasks = null;
let classTaskFilter = "all";
let classTaskQuery = "";

function makeCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    return Array.from(bytes).map(function (b) {
        return chars[b % chars.length];
    }).join("");
}


function classIcon(name) {
    return `<svg class="ico" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function classTone(id) {
    let hash = 0;
    for (const ch of String(id)) {
        hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    }
    return "ctone-" + (hash % CLASS_TONES);
}

function classInitials(name) {
    const words = String(name || "?").trim().split(/\s+/).filter(Boolean);
    const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] || "?").slice(0, 2);
    return letters.toUpperCase();
}

function classPlural(count, word) {
    return count + " " + word + (count === 1 ? "" : "s");
}

function classTodayString() {
    return new Date().toLocaleDateString("en-CA");
}

function classDaysUntil(dateString) {
    const due = new Date(dateString + "T00:00:00");
    const today = new Date(classTodayString() + "T00:00:00");
    return Math.round((due - today) / 86400000);
}

function classDue(dateString) {
    if (!dateString) {
        return { key: "none", label: "No due date", badge: "", days: null };
    }

    const days = classDaysUntil(dateString);

    if (days < 0) {
        return { key: "overdue", label: "Overdue by " + classPlural(-days, "day"), badge: "rejected", days: days };
    }
    if (days === 0) {
        return { key: "soon", label: "Due today", badge: "pending", days: days };
    }
    if (days === 1) {
        return { key: "soon", label: "Due tomorrow", badge: "pending", days: days };
    }
    if (days <= 7) {
        return { key: "soon", label: "Due in " + days + " days", badge: "pending", days: days };
    }
    return { key: "later", label: "Due " + classNiceDate(dateString), badge: "in-review", days: days };
}

function classNiceDate(dateString) {
    return new Date(dateString + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function classDateBlock(dateString) {
    if (!dateString) {
        return `<div class="ctask-date" aria-hidden="true"><span>No</span><b>–</b></div>`;
    }
    const parts = dateString.split("-");
    return `<div class="ctask-date" aria-hidden="true"><span>${CLASS_MONTHS[Number(parts[1]) - 1]}</span><b>${Number(parts[2])}</b></div>`;
}

function classRoleOf(item) {
    if (currentRole === "teacher") {
        return item.owner_id === currentUserId ? "owner" : "co";
    }
    const member = classMemberships[item.id];
    return member && member.is_officer ? "officer" : "member";
}

function classRoleLabel(item) {
    const role = classRoleOf(item);
    if (role === "owner") {
        return "Owner";
    }
    if (role === "co") {
        return "Co-teacher";
    }
    if (role === "officer") {
        const member = classMemberships[item.id];
        return member && member.officer_title ? member.officer_title : "Class officer";
    }
    return "Member";
}

function classRoleBadge(item) {
    const styles = { owner: "approved", co: "in-review", officer: "pending", member: "" };
    return `<span class="badge ${styles[classRoleOf(item)]}">${safe(classRoleLabel(item))}</span>`;
}

function classState(kind, icon, title, text, action) {
    return `
        <div class="class-state ${kind}">
            ${classIcon(icon)}
            <strong>${title}</strong>
            <p>${text}</p>
            ${action || ""}
        </div>
    `;
}

function classSkeleton(kind, count) {
    const items = [];
    for (let i = 0; i < count; i++) {
        items.push(kind === "cards"
            ? `<div class="class-card is-skeleton"><span class="sk sk-band"></span><span class="sk sk-line w70"></span><span class="sk sk-line w40"></span></div>`
            : `<span class="sk sk-row"></span>`);
    }
    return kind === "cards"
        ? `<div class="class-grid" aria-hidden="true">${items.join("")}</div>`
        : `<div class="sk-rows" aria-hidden="true">${items.join("")}</div>`;
}

function classBar(label, parts) {
    const total = parts.reduce(function (sum, part) { return sum + part.value; }, 0);

    if (!total) {
        return "";
    }

    const summary = parts.map(function (part) { return part.label + " " + part.value; }).join(", ");

    return `
        <div class="seg-bar" role="img" aria-label="${safeAttr(label + ": " + summary)}">
            ${parts.filter(function (part) { return part.value; }).map(function (part) {
                return `<span class="k-${part.key}" style="flex:${part.value}"></span>`;
            }).join("")}
        </div>
        <ul class="seg-legend">
            ${parts.map(function (part) {
                return `<li><i class="seg-dot k-${part.key}"></i>${part.label}<b>${part.value}</b></li>`;
            }).join("")}
        </ul>
    `;
}

function copyClassCode(code) {
    if (!navigator.clipboard) {
        toast("Copy is not available here. The class code is " + code + ".");
        return;
    }
    navigator.clipboard.writeText(code).then(function () {
        toast("Class code " + code + " copied.", false);
    }, function () {
        toast("Could not copy. The class code is " + code + ".");
    });
}

function setBusy(button, busy, busyText) {
    if (!button) {
        return;
    }
    if (busy) {
        button.dataset.label = button.innerHTML;
        button.disabled = true;
        button.textContent = busyText;
    } else {
        button.disabled = false;
        if (button.dataset.label) {
            button.innerHTML = button.dataset.label;
        }
    }
}


async function renderClasses() {
    const content = document.getElementById("main-content");
    const teacher = currentRole === "teacher";

    openClass = null;
    classAccess = null;
    classTasks = null;
    classQuery = "";
    classFilter = "all";

    const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    const filters = teacher
        ? [["all", "All"], ["owner", "My classes"], ["co", "Co-teaching"]]
        : [["all", "All"], ["officer", "Officer roles"]];

    content.innerHTML = `
        <section class="hero">
            <div class="hero-copy">
                <span class="pill-tag">${safe(today)}</span>
                <h2 class="hero-title">${teacher ? "Class Management" : "My Classes"}</h2>
                <p>${teacher
                    ? "Create classes, share the class code, and manage tasks, attendance and class officers."
                    : "Join a class with the code from your teacher, then open it to see tasks and updates."}</p>
            </div>
            ${heroArtSvg()}
        </section>

        <div class="stat-grid">
            <button type="button" class="stat-tile tone-green" data-class-jump>
                <svg class="ico"><use href="#i-book"/></svg>
                <strong id="class-stat-count">–</strong>
                <span>${teacher ? "Classes" : "Classes joined"}</span>
            </button>
            <button type="button" class="stat-tile tone-blue" data-goto="schedules">
                <svg class="ico"><use href="#i-clock"/></svg>
                <strong id="class-stat-today">–</strong>
                <span>Classes today</span>
            </button>
            <button type="button" class="stat-tile tone-sun" data-goto="schedules">
                <svg class="ico"><use href="#i-check"/></svg>
                <strong id="class-stat-left">–</strong>
                <span>Still to go today</span>
            </button>
            <button type="button" class="stat-tile tone-red" data-goto="schedules">
                <svg class="ico"><use href="#i-calendar"/></svg>
                <strong id="class-stat-week">–</strong>
                <span>Classes this week</span>
            </button>
        </div>

        <div class="quick-row">
            <button type="button" class="quick" data-goto="schedules"><svg class="ico"><use href="#i-clock"/></svg>Full schedule</button>
            <button type="button" class="quick" data-goto="changes"><svg class="ico"><use href="#i-swap"/></svg>Schedule changes</button>
            <button type="button" class="quick" data-goto="exams"><svg class="ico"><use href="#i-exam"/></svg>Exam rooms</button>
            <button type="button" class="quick" data-goto="rooms"><svg class="ico"><use href="#i-door"/></svg>Find a free room</button>
            <button type="button" class="quick" data-goto="map"><svg class="ico"><use href="#i-map"/></svg>Campus map</button>
        </div>

        <div class="dash-grid">
            <div class="dash-col">
                <section class="panel class-page-panel" id="class-panel">
                    <div class="panel-head">
                        <h3>${teacher ? "Your classes" : "Joined classes"}</h3>
                        <button type="button" id="class-form-toggle" aria-expanded="false" aria-controls="class-form-box">
                            ${classIcon("plus")}${teacher ? "New class" : "Join a class"}
                        </button>
                    </div>

                    <div id="class-form-box" class="class-form-box" hidden>
                        ${teacher ? `
                        <form id="class-create-form" class="grid-form">
                            <input type="text" id="class-name" placeholder="Class name" maxlength="80" required>
                            <input type="text" id="class-subject" placeholder="Subject" maxlength="80">
                            <button type="submit">Create class</button>
                        </form>
                        <p class="hint">A class code is made for you. Share it so students can join.</p>
                        ` : `
                        <form id="class-join-form" class="grid-form">
                            <input type="text" id="join-code" placeholder="Class code" maxlength="10" autocomplete="off" required>
                            <button type="submit">Join class</button>
                        </form>
                        <p class="hint">Ask your teacher for the 6-character class code.</p>
                        `}
                        <p id="class-status" class="status" role="status"></p>
                    </div>

                    <div class="class-toolbar">
                        <label class="search-field">
                            ${classIcon("search")}
                            <input type="search" id="class-search" placeholder="Search by name, subject${teacher ? " or code" : ""}" aria-label="Search classes" autocomplete="off">
                        </label>
                        <select id="class-sort" aria-label="Sort classes">
                            <option value="newest">Newest first</option>
                            <option value="name">Name A to Z</option>
                            <option value="subject">Subject</option>
                        </select>
                    </div>
                    <div class="chip-filters" role="group" aria-label="Filter classes">
                        ${filters.map(function (f) {
                            return `<button type="button" class="chip${f[0] === "all" ? " active" : ""}" data-class-filter="${f[0]}" aria-pressed="${f[0] === "all"}">${f[1]}</button>`;
                        }).join("")}
                    </div>
                    <p class="hint class-count" id="class-count" aria-live="polite"></p>
                    <div id="class-grid" aria-busy="true">${classSkeleton("cards", 3)}</div>
                </section>

                <section class="panel class-week-panel">
                    <div class="panel-head"><h3>Weekly schedule</h3></div>
                    <div id="week-classes">${classSkeleton("rows", 3)}</div>
                </section>
            </div>

            <div class="dash-col">
                <section class="panel">
                    <div class="panel-head">
                        <h3>Right now</h3>
                        <button type="button" class="ghost" data-goto="schedules">${teacher ? "Manage" : "Full schedule"}</button>
                    </div>
                    <div class="schedule-now">
                        <div class="schedule-highlight">
                            <span class="crumb">Current class</span>
                            <div id="current-class"><p class="hint">Checking your schedule...</p></div>
                        </div>
                        <div class="schedule-highlight next">
                            <span class="crumb">Next class</span>
                            <div id="next-class"><p class="hint">Checking your schedule...</p></div>
                        </div>
                    </div>
                </section>

                <section class="panel">
                    <div class="panel-head"><h3>Today's classes</h3></div>
                    <div id="today-classes">${classSkeleton("rows", 2)}</div>
                </section>
            </div>
        </div>
    `;

    document.getElementById("class-form-toggle").addEventListener("click", function () {
        toggleClassForm();
    });

    if (teacher) {
        document.getElementById("class-create-form").addEventListener("submit", createClass);
    } else {
        document.getElementById("class-join-form").addEventListener("submit", joinWithCode);
    }

    document.getElementById("class-search").addEventListener("input", function (event) {
        classQuery = event.target.value;
        drawClassGrid();
    });

    const sort = document.getElementById("class-sort");
    sort.value = classSort;
    sort.addEventListener("change", function (event) {
        classSort = event.target.value;
        drawClassGrid();
    });

    loadClassList();
    loadClassSchedule();
}

function toggleClassForm(open, focus) {
    const box = document.getElementById("class-form-box");
    const button = document.getElementById("class-form-toggle");

    if (!box || !button) {
        return;
    }

    const show = open === undefined ? box.hidden : open;
    box.hidden = !show;
    button.setAttribute("aria-expanded", String(show));

    if (show && focus !== false) {
        const first = box.querySelector("input");
        if (first) {
            first.focus();
        }
    }
}


const SCHEDULE_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SCHEDULE_DAY_NAMES = {
    Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday",
    Fri: "Friday", Sat: "Saturday", Sun: "Sunday"
};
const SCHEDULE_JS_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function setClassStat(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value == null ? "–" : String(value);
    }
}

function scheduleMinutes(time) {
    const parts = shortTime(time).split(":").map(Number);
    return parts[0] * 60 + parts[1];
}

function scheduleStatus(row, nowMinutes) {
    const start = scheduleMinutes(row.start_time);
    const end = scheduleMinutes(row.end_time);

    if (nowMinutes >= start && nowMinutes < end) {
        return "current";
    }
    return start > nowMinutes ? "upcoming" : "finished";
}

function scheduleDetails(row, dayLabel) {
    return `
        <p>${dayLabel ? safe(dayLabel) + " · " : ""}${shortTime(row.start_time)} to ${shortTime(row.end_time)}</p>
        <p class="hint">${row.section ? safe(row.section) + " · " : ""}${roomLabel(row.rooms)}${row.teacher_name ? " · " + safe(row.teacher_name) : ""}</p>
    `;
}

async function loadClassSchedule() {
    const { data, error } = await supabaseClient
        .from("schedules")
        .select("*, rooms(name, building)");

    const currentBox = document.getElementById("current-class");
    if (!currentBox) {
        return;
    }

    const nextBox = document.getElementById("next-class");
    const todayBox = document.getElementById("today-classes");
    const weekBox = document.getElementById("week-classes");

    if (error) {
        const failed = `<p class="empty">Could not load the schedule.</p>`;
        currentBox.innerHTML = "";
        nextBox.innerHTML = "";
        todayBox.innerHTML = failed;
        ["class-stat-today", "class-stat-left", "class-stat-week"].forEach(function (id) { setClassStat(id, null); });
        weekBox.innerHTML = "";
        return;
    }

    const byStart = function (a, b) { return a.start_time.localeCompare(b.start_time); };
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const todayIndex = now.getDay();
    const today = SCHEDULE_JS_DAYS[todayIndex];

    const todays = data.filter(function (row) { return row.day === today; }).sort(byStart);

    setClassStat("class-stat-today", todays.length);
    setClassStat("class-stat-left", todays.filter(function (row) { return scheduleStatus(row, nowMinutes) !== "finished"; }).length);
    setClassStat("class-stat-week", data.length);

    const current = todays.find(function (row) { return scheduleStatus(row, nowMinutes) === "current"; });

    currentBox.innerHTML = current
        ? `
            <strong>${safe(current.subject)}</strong>
            ${scheduleDetails(current)}
            <span class="schedule-pill now">In progress</span>
        `
        : `<p class="hint">You don't have a class right now.</p>`;

    let next = null;
    let daysAway = 0;

    for (let offset = 0; offset < 7 && !next; offset++) {
        const day = SCHEDULE_JS_DAYS[(todayIndex + offset) % 7];

        next = data
            .filter(function (row) {
                return row.day === day && (offset > 0 || scheduleMinutes(row.start_time) > nowMinutes);
            })
            .sort(byStart)[0] || null;

        daysAway = offset;
    }

    nextBox.innerHTML = next
        ? `
            <strong>${safe(next.subject)}</strong>
            ${scheduleDetails(next, SCHEDULE_DAY_NAMES[next.day])}
            <span class="schedule-pill">${daysAway === 0 ? "Later today" : daysAway === 1 ? "Tomorrow" : "In " + daysAway + " days"}</span>
        `
        : `<p class="hint">No upcoming classes in the next 7 days.</p>`;

    const labels = { current: "Now", upcoming: "Upcoming", finished: "Finished" };

    todayBox.innerHTML = todays.length
        ? todays.map(function (row) {
            const status = scheduleStatus(row, nowMinutes);
            return `
                <div class="schedule-item ${status}">
                    <div>
                        <strong>${safe(row.subject)}</strong>
                        ${scheduleDetails(row)}
                    </div>
                    <span class="schedule-pill ${status === "current" ? "now" : ""}">${labels[status]}</span>
                </div>
            `;
        }).join("")
        : `<p class="empty">No classes scheduled for today.</p>`;

    const week = SCHEDULE_WEEK.map(function (day) {
        const rows = data.filter(function (row) { return row.day === day; }).sort(byStart);

        if (!rows.length) {
            return "";
        }

        return `
            <div class="schedule-day ${day === today ? "today" : ""}">
                <h5>${SCHEDULE_DAY_NAMES[day]}</h5>
                ${rows.map(function (row) {
                    return `
                        <div class="schedule-item">
                            <div>
                                <strong>${safe(row.subject)}</strong>
                                ${scheduleDetails(row)}
                            </div>
                        </div>
                    `;
                }).join("")}
            </div>
        `;
    }).join("");

    weekBox.innerHTML = week || `<p class="empty">No classes have been scheduled yet.</p>`;
}

async function createClass(event) {
    event.preventDefault();

    const button = event.target.querySelector('button[type="submit"]');
    const name = field("class-name");

    if (!name) {
        showStatus("class-status", "Please enter a class name.", true);
        return;
    }

    setBusy(button, true, "Creating...");

    for (let attempt = 0; attempt < 4; attempt++) {
        const { error } = await supabaseClient.from("classes").insert({
            name: name,
            subject: field("class-subject"),
            code: makeCode(),
            owner_id: currentUserId
        });

        if (!error) {
            setBusy(button, false);
            document.getElementById("class-create-form").reset();
            showStatus("class-status", "", false);
            toggleClassForm(false);
            toast("Class \"" + name + "\" created.", false);
            loadClassList();
            return;
        }

        if (error.code !== "23505") {
            break;
        }
    }

    setBusy(button, false);
    showStatus("class-status", "Could not create the class. Please try again.", true);
}

async function joinWithCode(event) {
    event.preventDefault();

    const button = event.target.querySelector('button[type="submit"]');
    const code = field("join-code").toUpperCase();

    if (!code) {
        showStatus("class-status", "Please enter the class code.", true);
        return;
    }

    setBusy(button, true, "Joining...");
    const { data, error } = await supabaseClient.rpc("join_class", { p_code: code });
    setBusy(button, false);

    if (error) {
        showStatus("class-status", error.code === "23505"
            ? "You are already enrolled in a class. Students can join only one class."
            : error.message, true);
        return;
    }

    document.getElementById("class-join-form").reset();
    showStatus("class-status", "", false);
    toggleClassForm(false);
    toast("You joined " + data + ".", false);
    await loadClassList();

    const joined = Object.keys(classMemberships)[0];
    if (joined) {
        openClassDetail(joined);
    }
}

async function loadClassList() {
    const grid = document.getElementById("class-grid");
    const teacher = currentRole === "teacher";

    if (!grid) {
        return;
    }

    grid.setAttribute("aria-busy", "true");

    const requests = [
        supabaseClient.from("classes").select("*").order("created_at", { ascending: false })
    ];

    if (!teacher) {
        requests.push(supabaseClient
            .from("class_members")
            .select("class_id, is_officer, officer_title, can_attendance, can_assignments, can_announcements")
            .eq("student_id", currentUserId));
    }

    const results = await Promise.all(requests);
    const classes = results[0];
    const members = results[1];

    const box = document.getElementById("class-grid");
    if (!box) {
        return;
    }
    box.setAttribute("aria-busy", "false");

    if (classes.error) {
        setClassStat("class-stat-count", null);
        document.getElementById("class-count").textContent = "";
        box.innerHTML = classState("error", "book", "Could not load your classes",
            "Check your internet connection and try again.",
            `<button type="button" class="ghost" data-class-retry>Try again</button>`);
        return;
    }

    classCache = classes.data;
    classMemberships = {};

    if (members && !members.error) {
        members.data.forEach(function (row) {
            classMemberships[row.class_id] = row;
        });
    }

    setClassStat("class-stat-count", classCache.length);

    if (!teacher && Object.keys(classMemberships).length > 0) {
        // Students may join only one class; the database enforces this too.
        toggleClassForm(false);
        document.getElementById("class-form-toggle").hidden = true;
    }

    if (classCache.length === 0) {
        toggleClassForm(true, false);
    }

    drawClassGrid();
}

function drawClassGrid() {
    const grid = document.getElementById("class-grid");
    const count = document.getElementById("class-count");
    const teacher = currentRole === "teacher";

    if (!grid || grid.getAttribute("aria-busy") === "true") {
        return;
    }

    const query = classQuery.trim().toLowerCase();

    let list = classCache.filter(function (item) {
        return classFilter === "all" || classRoleOf(item) === classFilter;
    });

    if (query) {
        list = list.filter(function (item) {
            return [item.name, item.subject, teacher ? item.code : ""].some(function (value) {
                return String(value || "").toLowerCase().indexOf(query) !== -1;
            });
        });
    }

    list = list.slice().sort(function (a, b) {
        if (classSort === "name") {
            return String(a.name).localeCompare(String(b.name));
        }
        if (classSort === "subject") {
            return String(a.subject || "~").localeCompare(String(b.subject || "~")) || String(a.name).localeCompare(String(b.name));
        }
        return String(b.created_at).localeCompare(String(a.created_at));
    });

    const filtered = query || classFilter !== "all";
    const total = classCache.length + (classCache.length === 1 ? " class" : " classes");
    count.textContent = classCache.length ? (filtered ? "Showing " + list.length + " of " + total : total) : "";

    if (classCache.length === 0) {
        grid.innerHTML = teacher
            ? classState("empty", "book", "No classes yet", "Create your first class, then share its code with your students.",
                `<button type="button" data-class-form-open>${classIcon("plus")}Create a class</button>`)
            : classState("empty", "book", "You haven't joined a class yet", "Enter the class code from your teacher to join.",
                `<button type="button" data-class-form-open>${classIcon("plus")}Join a class</button>`);
        return;
    }

    if (list.length === 0) {
        grid.innerHTML = classState("empty", "search",
            query ? "No classes match \"" + safe(classQuery.trim()) + "\"" : "No classes in this filter",
            "Try a different name, subject" + (teacher ? " or class code" : "") + ", or show all classes.",
            `<button type="button" class="ghost" data-class-clear>Clear search and filters</button>`);
        return;
    }

    grid.innerHTML = `<div class="class-grid">${list.map(classCard).join("")}</div>`;
}

function classCard(item, index) {
    const teacher = currentRole === "teacher";
    const owner = classRoleOf(item) === "owner";

    return `
        <article class="class-card ${classTone(item.id)}" style="--i:${Math.min(index, 8)}" data-open-class="${safeAttr(item.id)}">
            <div class="class-card-band">
                <span class="class-avatar" aria-hidden="true">${safe(classInitials(item.name))}</span>
                ${classRoleBadge(item)}
            </div>
            <div class="class-card-body">
                <h4>${safe(item.name)}</h4>
                <p>${item.subject ? safe(item.subject) : "No subject set"}</p>
            </div>
            <div class="class-card-foot">
                ${teacher
                    ? `<span class="code-tag" title="Class code">${classIcon("key")}<b>${safe(item.code)}</b></span>`
                    : `<span class="hint">Tasks, attendance and updates</span>`}
                <div class="class-card-actions">
                    ${teacher ? `<button type="button" class="icon-btn" data-copy-code="${safeAttr(item.code)}" aria-label="Copy class code for ${safeAttr(item.name)}" title="Copy class code">${classIcon("copy")}</button>` : ""}
                    ${owner ? `<button type="button" class="icon-btn remove" data-delete-class="${safeAttr(item.id)}" aria-label="Delete ${safeAttr(item.name)}" title="Delete class">${classIcon("trash")}</button>` : ""}
                    <button type="button" class="class-open" data-open-class="${safeAttr(item.id)}" aria-label="Open ${safeAttr(item.name)}">Open${classIcon("arrow")}</button>
                </div>
            </div>
        </article>
    `;
}


async function openClassDetail(id, section) {
    const item = classCache.find(function (c) { return c.id === id; });

    if (!item) {
        toast("That class could not be found. It may have been deleted.");
        return;
    }

    const teacher = currentRole === "teacher";
    let membership = classMemberships[id] || null;

    if (!teacher) {
        const { data } = await supabaseClient
            .from("class_members")
            .select("class_id, is_officer, officer_title, can_attendance, can_assignments, can_announcements")
            .eq("class_id", id)
            .eq("student_id", currentUserId)
            .maybeSingle();

        if (data) {
            membership = data;
            classMemberships[id] = data;
        }
    }

    const officer = Boolean(membership && membership.is_officer);
    const access = {
        teacher: teacher,
        owner: teacher && item.owner_id === currentUserId,
        attendance: teacher || (officer && membership.can_attendance),
        assign: teacher || Boolean(membership && membership.can_assignments),
        post: teacher || Boolean(membership && membership.can_announcements),
        officer: officer
    };

    const sections = [["overview", "Overview", "home"], ["assignments", "Assignments", "check"]];
    if (access.attendance) {
        sections.push(["attendance", "Attendance", "calendar"]);
    }
    if (access.teacher) {
        sections.push(["officers", "Students & Officers", "users"]);
    }
    if (access.owner) {
        sections.push(["teachers", "Teachers", "teacher"]);
    }
    access.sections = sections.map(function (s) { return s[0]; });

    openClass = item;
    classAccess = access;
    classTasks = null;
    classTaskFilter = "all";
    classTaskQuery = "";

    const content = document.getElementById("main-content");

    content.innerHTML = `
        <div class="cw">
            <button type="button" class="ghost cw-back" data-classes-back>${classIcon("back")}All classes</button>

            <header class="cw-head ${classTone(item.id)}">
                <span class="class-avatar lg" aria-hidden="true">${safe(classInitials(item.name))}</span>
                <div class="cw-title">
                    <span class="crumb">Class workspace</span>
                    <h2>${safe(item.name)}</h2>
                    <p>${item.subject ? safe(item.subject) : "No subject set"} · ${safe(classRoleLabel(item))}</p>
                </div>
                <div class="cw-head-actions">
                    ${teacher ? `
                    <div class="code-chip">
                        <span>Class code</span>
                        <b id="cw-code">${safe(item.code)}</b>
                        <button type="button" class="icon-btn" id="cw-copy" data-copy-code="${safeAttr(item.code)}" aria-label="Copy class code" title="Copy class code">${classIcon("copy")}</button>
                    </div>` : ""}
                    ${access.owner ? `
                    <button type="button" class="ghost" data-new-code="${safeAttr(item.id)}">${classIcon("refresh")}New code</button>
                    <button type="button" class="danger" data-delete-class="${safeAttr(item.id)}">${classIcon("trash")}Delete class</button>` : ""}
                </div>
            </header>

            <div class="cw-layout">
                <nav class="cw-menu" aria-label="Class sections">
                    <span class="crumb">Class menu</span>
                    ${sections.map(function (s) {
                        return `<button type="button" class="cw-link" data-tab="${s[0]}">${classIcon(s[2])}<span>${s[1]}</span></button>`;
                    }).join("")}
                </nav>

                <section class="cw-main" id="class-tab" tabindex="-1"></section>

                <section class="panel cw-side" role="complementary" aria-labelledby="cw-ann-heading">
                    <div class="panel-head">
                        <h3 id="cw-ann-heading">Announcements</h3>
                        ${access.post ? `<button type="button" class="ghost" id="cw-ann-toggle" aria-expanded="false" aria-controls="cw-ann-form">${classIcon("plus")}Add</button>` : ""}
                    </div>
                    ${access.post ? `
                    <form id="cw-ann-form" class="cw-ann-form" hidden>
                        <input type="text" id="cw-ann-title" placeholder="Title" aria-label="Announcement title" maxlength="120" required>
                        <textarea id="cw-ann-body" placeholder="Write an update for this class" aria-label="Announcement message" rows="3" required></textarea>
                        <div class="form-actions">
                            <button type="submit">Post</button>
                            <button type="button" class="ghost" data-cw-ann-cancel>Cancel</button>
                        </div>
                        <p id="cw-ann-status" class="status" role="status"></p>
                    </form>` : ""}
                    <div id="cw-ann-list" aria-busy="true">${classSkeleton("rows", 2)}</div>
                </section>
            </div>
        </div>
    `;

    if (access.post) {
        document.getElementById("cw-ann-toggle").addEventListener("click", function () {
            toggleAnnForm();
        });
        document.getElementById("cw-ann-form").addEventListener("submit", postClassAnnouncement);
    }

    content.scrollIntoView({ block: "start" });
    window.scrollTo({ top: 0 });

    showTab(section || "overview");
    loadClassAnnouncements();
}

function showTab(name) {
    if (!classAccess || classAccess.sections.indexOf(name) === -1) {
        name = "overview";
    }

    classSection = name;

    document.querySelectorAll(".cw-menu [data-tab]").forEach(function (button) {
        const on = button.dataset.tab === name;
        button.classList.toggle("active", on);
        if (on) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });

    if (name === "assignments") {
        tabAssignments();
    } else if (name === "attendance") {
        tabAttendance();
    } else if (name === "officers") {
        tabOfficers();
    } else if (name === "teachers") {
        tabTeachers();
    } else {
        tabOverview();
    }
}

function sectionHead(title, text, action) {
    return `
        <div class="cw-section-head">
            <div>
                <h3>${title}</h3>
                ${text ? `<p class="hint" id="cw-section-note">${text}</p>` : ""}
            </div>
            ${action || ""}
        </div>
    `;
}

async function loadClassTasks(force) {
    if (classTasks && !force) {
        return { data: classTasks };
    }

    const cls = openClass;
    const { data, error } = await supabaseClient
        .from("assignments")
        .select("*")
        .eq("class_id", cls.id)
        .order("due_date", { ascending: true });

    if (openClass !== cls) {
        return { stale: true };
    }
    if (error) {
        return { error: error };
    }

    classTasks = data;
    return { data: data };
}


async function tabOverview() {
    const box = document.getElementById("class-tab");
    const cls = openClass;
    const access = classAccess;

    box.innerHTML = `
        ${sectionHead("Class overview", "Here's what's happening in " + safe(cls.name) + ".")}

        <div class="stat-grid cw-stats">
            ${access.teacher || access.attendance ? `
            <button type="button" class="stat-tile tone-green" ${access.teacher ? `data-tab="officers"` : `data-tab="attendance"`}>
                <svg class="ico"><use href="#i-users"/></svg>
                <strong id="cw-stat-students">–</strong>
                <span>Students</span>
            </button>` : `
            <div class="stat-tile tone-green">
                <svg class="ico"><use href="#i-student"/></svg>
                <strong class="stat-text">${safe(classRoleLabel(cls))}</strong>
                <span>Your role</span>
            </div>`}
            <button type="button" class="stat-tile tone-blue" data-tab="assignments">
                <svg class="ico"><use href="#i-check"/></svg>
                <strong id="cw-stat-tasks">–</strong>
                <span>Tasks posted</span>
            </button>
            <button type="button" class="stat-tile tone-sun" data-tab="assignments" data-task-preset="upcoming">
                <svg class="ico"><use href="#i-calendar"/></svg>
                <strong id="cw-stat-week">–</strong>
                <span>Due in 7 days</span>
            </button>
            <button type="button" class="stat-tile tone-red" data-tab="assignments" data-task-preset="overdue">
                <svg class="ico"><use href="#i-clock"/></svg>
                <strong id="cw-stat-overdue">–</strong>
                <span>Past due</span>
            </button>
        </div>

        <div class="cw-grid">
            <section class="panel">
                <div class="panel-head">
                    <h3>Upcoming deadlines</h3>
                    <button type="button" class="ghost" data-tab="assignments">All tasks</button>
                </div>
                <div id="cw-deadlines" aria-busy="true">${classSkeleton("rows", 3)}</div>
            </section>

            <section class="panel">
                <div class="panel-head"><h3>Task progress</h3></div>
                <div id="cw-progress" aria-busy="true">${classSkeleton("rows", 2)}</div>
            </section>

            ${access.attendance ? `
            <section class="panel">
                <div class="panel-head">
                    <h3>Today's attendance</h3>
                    <button type="button" class="ghost" data-tab="attendance">Take attendance</button>
                </div>
                <div id="cw-attendance" aria-busy="true">${classSkeleton("rows", 2)}</div>
            </section>` : ""}

            ${access.teacher ? `
            <section class="panel">
                <div class="panel-head">
                    <h3>Class officers</h3>
                    <button type="button" class="ghost" data-tab="officers">Manage</button>
                </div>
                <div id="cw-officers" aria-busy="true">${classSkeleton("rows", 2)}</div>
            </section>` : ""}

            <section class="panel">
                <div class="panel-head">
                    <h3>Class times</h3>
                    <button type="button" class="ghost" data-goto="schedules">Full schedule</button>
                </div>
                <div id="cw-times" aria-busy="true">${classSkeleton("rows", 2)}</div>
            </section>
        </div>
    `;

    const needRoster = access.teacher || access.attendance;

    const results = await Promise.all([
        loadClassTasks(true),
        needRoster ? supabaseClient.rpc("class_roster", { p_class: cls.id }) : Promise.resolve(null),
        access.attendance
            ? supabaseClient.from("attendance").select("student_id, status").eq("class_id", cls.id).eq("att_date", classTodayString())
            : Promise.resolve(null),
        supabaseClient.from("schedules").select("*, rooms(name, building)")
    ]);

    if (openClass !== cls || classSection !== "overview" || !document.getElementById("cw-deadlines")) {
        return;
    }

    drawOverviewTasks(results[0]);

    const roster = results[1];
    if (roster) {
        drawOverviewRoster(roster, results[2]);
    }

    drawOverviewTimes(results[3], cls);
}

function drawOverviewTasks(result) {
    const deadlines = document.getElementById("cw-deadlines");
    const progress = document.getElementById("cw-progress");
    deadlines.setAttribute("aria-busy", "false");
    progress.setAttribute("aria-busy", "false");

    if (result.stale) {
        return;
    }

    if (result.error) {
        const retry = `<button type="button" class="ghost" data-tab="overview">Try again</button>`;
        deadlines.innerHTML = classState("error", "check", "Could not load tasks", "Check your connection and try again.", retry);
        progress.innerHTML = "";
        return;
    }

    const tasks = result.data.map(function (task) {
        return Object.assign({}, task, { due: classDue(task.due_date) });
    });

    const week = tasks.filter(function (t) { return t.due.days !== null && t.due.days >= 0 && t.due.days <= 7; });
    const overdue = tasks.filter(function (t) { return t.due.key === "overdue"; });
    const later = tasks.filter(function (t) { return t.due.key === "later"; });
    const undated = tasks.filter(function (t) { return t.due.key === "none"; });

    setClassStat("cw-stat-tasks", tasks.length);
    setClassStat("cw-stat-week", week.length);
    setClassStat("cw-stat-overdue", overdue.length);

    deadlines.innerHTML = week.length
        ? `<ul class="deadline-list">${week.map(function (t) {
            return `
                <li class="deadline-row ${t.due.key}">
                    ${classDateBlock(t.due_date)}
                    <div>
                        <strong>${safe(t.title)}</strong>
                        <span class="badge ${t.due.badge}">${t.due.label}</span>
                    </div>
                </li>
            `;
        }).join("")}</ul>`
        : classState("empty", "calendar", "No deadlines this week", "Nothing is due in the next 7 days.",
            classAccess.assign ? `<button type="button" class="ghost" data-tab="assignments" data-task-new>Post a task</button>` : "");

    const passed = overdue.length;
    const dated = tasks.length - undated.length;
    const percent = dated ? Math.round((passed / dated) * 100) : 0;

    progress.innerHTML = tasks.length
        ? `
            <div class="cw-progress-top">
                <strong>${percent}%</strong>
                <span class="hint">of dated tasks are past their due date (${passed} of ${dated})</span>
            </div>
            ${classBar("Task status", [
                { key: "overdue", label: "Past due", value: overdue.length },
                { key: "soon", label: "Due in 7 days", value: week.length },
                { key: "later", label: "Later", value: later.length },
                { key: "none", label: "No due date", value: undated.length }
            ])}
        `
        : classState("empty", "check", "No tasks posted yet",
            classAccess.assign ? "Post the first task to start tracking progress." : "Tasks from your teacher will show here.",
            classAccess.assign ? `<button type="button" class="ghost" data-tab="assignments" data-task-new>Post a task</button>` : "");
}

function drawOverviewRoster(roster, attendance) {
    const officersBox = document.getElementById("cw-officers");
    const attendanceBox = document.getElementById("cw-attendance");

    if (roster.error) {
        setClassStat("cw-stat-students", null);
        const failed = classState("error", "users", "Could not load the class list", "Check your connection and try again.",
            `<button type="button" class="ghost" data-tab="overview">Try again</button>`);
        if (officersBox) { officersBox.innerHTML = failed; officersBox.setAttribute("aria-busy", "false"); }
        if (attendanceBox) { attendanceBox.innerHTML = failed; attendanceBox.setAttribute("aria-busy", "false"); }
        return;
    }

    const students = roster.data || [];
    setClassStat("cw-stat-students", students.length);

    const noStudents = classState("empty", "users", "No students yet",
        "Students appear here after they join with the class code.",
        openClass && classAccess.teacher ? `<button type="button" class="ghost" data-copy-code="${safeAttr(openClass.code)}">${classIcon("copy")}Copy class code</button>` : "");

    if (officersBox) {
        officersBox.setAttribute("aria-busy", "false");
        const officers = students.filter(function (s) { return s.is_officer; });

        officersBox.innerHTML = !students.length
            ? noStudents
            : officers.length
                ? `<ul class="officer-chips">${officers.map(function (s) {
                    return `<li><span class="mini-avatar" aria-hidden="true">${safe(classInitials(s.full_name))}</span><div><strong>${safe(s.full_name)}</strong><span class="hint">${safe(s.officer_title || "Officer")}</span></div></li>`;
                }).join("")}</ul>`
                : classState("empty", "users", "No officers yet", "Choose class officers and what they may do.",
                    `<button type="button" class="ghost" data-tab="officers">Choose officers</button>`);
    }

    if (attendanceBox) {
        attendanceBox.setAttribute("aria-busy", "false");

        if (!students.length) {
            attendanceBox.innerHTML = noStudents;
            return;
        }

        const counts = { Present: 0, Late: 0, Absent: 0, Excused: 0 };
        const records = attendance && !attendance.error ? attendance.data : [];
        records.forEach(function (r) {
            if (counts[r.status] !== undefined) {
                counts[r.status]++;
            }
        });
        const marked = records.length;

        attendanceBox.innerHTML = `
            <div class="cw-progress-top">
                <strong>${marked ? Math.round(((counts.Present + counts.Late) / students.length) * 100) + "%" : "–"}</strong>
                <span class="hint">${marked ? "of students are in class today (present or late)" : "Attendance has not been taken today."}</span>
            </div>
            ${classBar("Today's attendance", [
                { key: "present", label: "Present", value: counts.Present },
                { key: "late", label: "Late", value: counts.Late },
                { key: "absent", label: "Absent", value: counts.Absent },
                { key: "excused", label: "Excused", value: counts.Excused },
                { key: "none", label: "Not marked", value: Math.max(students.length - marked, 0) }
            ])}
        `;
    }
}

function drawOverviewTimes(result, cls) {
    const box = document.getElementById("cw-times");
    box.setAttribute("aria-busy", "false");

    if (result.error) {
        box.innerHTML = classState("error", "clock", "Could not load the schedule", "Check your connection and try again.",
            `<button type="button" class="ghost" data-tab="overview">Try again</button>`);
        return;
    }

    const names = [cls.subject, cls.name]
        .filter(Boolean)
        .map(function (value) { return String(value).trim().toLowerCase(); });

    const rows = result.data
        .filter(function (row) { return names.indexOf(String(row.subject || "").trim().toLowerCase()) !== -1; })
        .sort(function (a, b) {
            return SCHEDULE_WEEK.indexOf(a.day) - SCHEDULE_WEEK.indexOf(b.day) || a.start_time.localeCompare(b.start_time);
        });

    box.innerHTML = rows.length
        ? rows.map(function (row) {
            return `
                <div class="schedule-item">
                    <div>
                        <strong>${safe(SCHEDULE_DAY_NAMES[row.day] || row.day)}</strong>
                        ${scheduleDetails(row)}
                    </div>
                </div>
            `;
        }).join("")
        : classState("empty", "clock", "No class times found",
            "No schedule entries match \"" + safe(cls.subject || cls.name) + "\" yet.", "");
}


function tabAssignments(openForm) {
    const box = document.getElementById("class-tab");
    const access = classAccess;
    const filters = [["all", "All"], ["upcoming", "Upcoming"], ["overdue", "Past due"], ["none", "No due date"]];

    box.innerHTML = `
        ${sectionHead("Assignments", "Loading tasks...",
            access.assign ? `<button type="button" id="task-form-toggle" aria-expanded="false" aria-controls="assign-box">${classIcon("plus")}New task</button>` : "")}

        ${access.assign ? `
        <section class="panel cw-form-panel" id="assign-box" hidden>
            <form id="assign-form" class="grid-form">
                <input type="text" id="as-title" placeholder="Title" maxlength="120" required>
                <label>Due date <input type="date" id="as-due"></label>
                <textarea id="as-details" placeholder="Details" rows="3"></textarea>
                <div class="form-actions">
                    <button type="submit">Post task</button>
                    <button type="button" class="ghost" data-task-form-close>Cancel</button>
                </div>
            </form>
            <p id="assign-status" class="status" role="status"></p>
        </section>` : ""}

        <div class="class-toolbar">
            <label class="search-field">
                ${classIcon("search")}
                <input type="search" id="task-search" placeholder="Search tasks" aria-label="Search tasks" autocomplete="off" value="${safeAttr(classTaskQuery)}">
            </label>
        </div>
        <div class="chip-filters" role="group" aria-label="Filter tasks">
            ${filters.map(function (f) {
                const on = f[0] === classTaskFilter;
                return `<button type="button" class="chip${on ? " active" : ""}" data-ctask-filter="${f[0]}" aria-pressed="${on}">${f[1]}</button>`;
            }).join("")}
        </div>
        <div id="assign-list" aria-busy="true">${classSkeleton("rows", 3)}</div>
    `;

    if (access.assign) {
        document.getElementById("task-form-toggle").addEventListener("click", function () {
            toggleTaskForm();
        });
        document.getElementById("assign-form").addEventListener("submit", addAssignment);
        if (openForm) {
            toggleTaskForm(true);
        }
    }

    document.getElementById("task-search").addEventListener("input", function (event) {
        classTaskQuery = event.target.value;
        drawAssignments();
    });

    loadAssignments(false);
}

function toggleTaskForm(open) {
    const box = document.getElementById("assign-box");
    const button = document.getElementById("task-form-toggle");

    if (!box || !button) {
        return;
    }

    const show = open === undefined ? box.hidden : open;
    box.hidden = !show;
    button.setAttribute("aria-expanded", String(show));

    if (show) {
        document.getElementById("as-title").focus();
    }
}

async function addAssignment(event) {
    event.preventDefault();

    const button = event.target.querySelector('button[type="submit"]');
    const title = field("as-title");

    if (!title) {
        showStatus("assign-status", "Please give the task a title.", true);
        return;
    }

    setBusy(button, true, "Posting...");

    const { error } = await supabaseClient.from("assignments").insert({
        class_id: openClass.id,
        title: title,
        details: field("as-details"),
        due_date: field("as-due") || null,
        created_by: currentUserId
    });

    setBusy(button, false);

    if (error) {
        showStatus("assign-status", "Could not post the task. Please try again.", true);
        return;
    }

    document.getElementById("assign-form").reset();
    showStatus("assign-status", "", false);
    toggleTaskForm(false);
    toast("Task \"" + title + "\" posted.", false);
    loadAssignments(true);
}

async function loadAssignments(force) {
    if (!document.getElementById("assign-list")) {
        return;
    }

    const result = await loadClassTasks(force);
    const list = document.getElementById("assign-list");

    if (result.stale || !list) {
        return;
    }

    list.setAttribute("aria-busy", "false");

    if (result.error) {
        document.getElementById("cw-section-note").textContent = "";
        list.innerHTML = classState("error", "check", "Could not load tasks", "Check your connection and try again.",
            `<button type="button" class="ghost" data-tab="assignments">Try again</button>`);
        return;
    }

    drawAssignments();
}

function drawAssignments() {
    const list = document.getElementById("assign-list");
    const note = document.getElementById("cw-section-note");

    if (!list || !classTasks) {
        return;
    }

    const access = classAccess;
    const query = classTaskQuery.trim().toLowerCase();

    const tasks = classTasks.map(function (task) {
        return Object.assign({}, task, { due: classDue(task.due_date) });
    }).sort(function (a, b) {
        if (!a.due_date || !b.due_date) {
            return a.due_date ? -1 : b.due_date ? 1 : 0;
        }
        return a.due_date.localeCompare(b.due_date);
    });

    const shown = tasks.filter(function (task) {
        if (classTaskFilter === "upcoming" && !(task.due.days !== null && task.due.days >= 0)) {
            return false;
        }
        if (classTaskFilter === "overdue" && task.due.key !== "overdue") {
            return false;
        }
        if (classTaskFilter === "none" && task.due.key !== "none") {
            return false;
        }
        return !query || (String(task.title) + " " + String(task.details || "")).toLowerCase().indexOf(query) !== -1;
    });

    note.textContent = tasks.length
        ? (shown.length === tasks.length ? classPlural(tasks.length, "task") : "Showing " + shown.length + " of " + classPlural(tasks.length, "task"))
        : "No tasks yet";

    if (!tasks.length) {
        list.innerHTML = access.assign
            ? classState("empty", "check", "No tasks yet", "Post the first task for this class.",
                `<button type="button" data-task-form-open>${classIcon("plus")}New task</button>`)
            : classState("empty", "check", "No tasks yet", "Your teacher hasn't posted any tasks for this class.", "");
        return;
    }

    if (!shown.length) {
        list.innerHTML = classState("empty", "search", "No tasks match", "Try another word, or show all tasks.",
            `<button type="button" class="ghost" data-ctask-clear>Clear search and filters</button>`);
        return;
    }

    list.innerHTML = `<ul class="ctask-list">${shown.map(function (task) {
        const canRemove = access.teacher || task.created_by === currentUserId;
        return `
            <li class="ctask ${task.due.key}">
                ${classDateBlock(task.due_date)}
                <div class="ctask-body">
                    <h4>${safe(task.title)}</h4>
                    ${task.details ? `<p>${safe(task.details)}</p>` : ""}
                    <span class="badge ${task.due.badge}">${task.due.label}</span>
                </div>
                ${canRemove ? `<button type="button" class="icon-btn remove" data-cdel="assignments" data-id="${safeAttr(task.id)}" aria-label="Remove task ${safeAttr(task.title)}" title="Remove task">${classIcon("trash")}</button>` : ""}
            </li>
        `;
    }).join("")}</ul>`;
}


function tabAttendance() {
    const box = document.getElementById("class-tab");
    const today = classTodayString();

    box.innerHTML = `
        ${sectionHead("Attendance", "Only teachers and officers allowed to take attendance can see these records.")}
        <section class="panel">
            <form id="att-form" class="att-toolbar">
                <label class="att-date">Date <input type="date" id="att-date" value="${today}" required></label>
                <label class="search-field">
                    ${classIcon("search")}
                    <input type="search" id="att-search" placeholder="Find a student" aria-label="Find a student" autocomplete="off">
                </label>
                <button type="button" class="ghost" data-att-all>Mark all present</button>
                <button type="submit" id="att-save">Save attendance</button>
            </form>
            <div id="att-summary" class="att-summary" aria-live="polite"></div>
            <p id="att-status" class="status" role="status"></p>
            <div id="att-list" aria-busy="true">${classSkeleton("rows", 4)}</div>
        </section>
    `;

    document.getElementById("att-date").addEventListener("change", loadAttendance);
    document.getElementById("att-form").addEventListener("submit", saveAttendance);
    document.getElementById("att-search").addEventListener("input", function (event) {
        filterRows("#att-list .att-row", event.target.value);
    });
    document.getElementById("att-list").addEventListener("change", updateAttendanceSummary);
    loadAttendance();
}

function filterRows(selector, value) {
    const query = value.trim().toLowerCase();
    document.querySelectorAll(selector).forEach(function (row) {
        row.hidden = Boolean(query) && row.dataset.name.indexOf(query) === -1;
    });
}

async function loadAttendance() {
    const list = document.getElementById("att-list");
    const cls = openClass;
    const date = field("att-date");

    list.setAttribute("aria-busy", "true");
    list.innerHTML = classSkeleton("rows", 4);
    document.getElementById("att-summary").innerHTML = "";

    const results = await Promise.all([
        supabaseClient.rpc("class_roster", { p_class: cls.id }),
        supabaseClient.from("attendance").select("student_id, status").eq("class_id", cls.id).eq("att_date", date)
    ]);

    if (openClass !== cls || !document.getElementById("att-list")) {
        return;
    }

    list.setAttribute("aria-busy", "false");
    const roster = results[0];

    if (roster.error) {
        list.innerHTML = classState("error", "users", "Could not load the class list", "Check your connection and try again.",
            `<button type="button" class="ghost" data-tab="attendance">Try again</button>`);
        return;
    }

    if (!roster.data.length) {
        list.innerHTML = classState("empty", "users", "No students yet", "Students appear here after they join with the class code.",
            classAccess.teacher ? `<button type="button" class="ghost" data-copy-code="${safeAttr(cls.code)}">${classIcon("copy")}Copy class code</button>` : "");
        return;
    }

    const saved = {};
    (results[1].data || []).forEach(function (r) {
        saved[r.student_id] = r.status;
    });
    list.dataset.saved = String(Object.keys(saved).length);

    list.innerHTML = roster.data.map(function (student) {
        const current = saved[student.student_id] || "Present";
        const name = String(student.full_name || "Student");
        return `
            <div class="att-row" data-student="${safeAttr(student.student_id)}" data-name="${safeAttr(name.toLowerCase())}">
                <div class="att-who">
                    <span class="mini-avatar" aria-hidden="true">${safe(classInitials(name))}</span>
                    <div>
                        <strong>${safe(name)}</strong>
                        <span class="hint">${student.section ? safe(student.section) : "No section"}${saved[student.student_id] ? "" : " · not saved yet"}</span>
                    </div>
                </div>
                <div class="seg-control" role="radiogroup" aria-label="Attendance for ${safeAttr(name)}">
                    ${ATTENDANCE_STATUS.map(function (status) {
                        return `<label class="seg-opt ${status.toLowerCase()}"><input type="radio" name="att-${safeAttr(student.student_id)}" value="${status}"${status === current ? " checked" : ""}><span>${status}</span></label>`;
                    }).join("")}
                </div>
            </div>
        `;
    }).join("");

    updateAttendanceSummary();
}

function updateAttendanceSummary() {
    const summary = document.getElementById("att-summary");
    const list = document.getElementById("att-list");
    const rows = document.querySelectorAll("#att-list .att-row");

    if (!summary || !rows.length) {
        return;
    }

    const counts = { Present: 0, Late: 0, Absent: 0, Excused: 0 };
    rows.forEach(function (row) {
        const picked = row.querySelector("input:checked");
        if (picked) {
            counts[picked.value]++;
        }
    });

    const saved = Number(list.dataset.saved || 0);

    summary.innerHTML = `
        ${ATTENDANCE_STATUS.map(function (status) {
            return `<span class="att-count ${status.toLowerCase()}"><i class="seg-dot k-${status.toLowerCase()}"></i>${status}<b>${counts[status]}</b></span>`;
        }).join("")}
        <span class="hint">${saved === rows.length ? "Saved for this date" : saved ? saved + " of " + rows.length + " saved" : "Not saved yet"}</span>
    `;
}

async function saveAttendance(event) {
    event.preventDefault();

    const date = field("att-date");
    const rows = document.querySelectorAll("#att-list .att-row");

    if (!date) {
        showStatus("att-status", "Please choose a date.", true);
        return;
    }

    if (rows.length === 0) {
        showStatus("att-status", "No students have joined this class yet.", true);
        return;
    }

    const records = Array.from(rows).map(function (row) {
        const picked = row.querySelector("input:checked");
        return {
            class_id: openClass.id,
            student_id: row.dataset.student,
            att_date: date,
            status: picked ? picked.value : "Present",
            marked_by: currentUserId
        };
    });

    const button = document.getElementById("att-save");
    setBusy(button, true, "Saving...");

    const { error } = await supabaseClient
        .from("attendance")
        .upsert(records, { onConflict: "class_id,student_id,att_date" });

    setBusy(button, false);

    if (error) {
        showStatus("att-status", "Could not save attendance. Please try again.", true);
        return;
    }

    showStatus("att-status", "", false);
    toast("Attendance saved for " + classNiceDate(date) + ".", false);
    loadAttendance();
}


function tabOfficers() {
    const box = document.getElementById("class-tab");

    box.innerHTML = `
        ${sectionHead("Students & Officers", "Choose what each student may do. Taking attendance also needs Officer ticked.")}
        <section class="panel">
            <div class="class-toolbar">
                <label class="search-field">
                    ${classIcon("search")}
                    <input type="search" id="officer-search" placeholder="Find a student" aria-label="Find a student" autocomplete="off">
                </label>
                <span class="hint" id="officer-count"></span>
            </div>
            <p id="officer-status" class="status" role="status"></p>
            <div id="officer-list" aria-busy="true">${classSkeleton("rows", 4)}</div>
        </section>
    `;

    document.getElementById("officer-search").addEventListener("input", function (event) {
        filterRows("#officer-list .officer-row", event.target.value);
    });

    loadOfficers();
}

async function loadOfficers() {
    const list = document.getElementById("officer-list");
    const cls = openClass;

    const results = await Promise.all([
        supabaseClient.rpc("class_roster", { p_class: cls.id }),
        // class_roster predates can_announcements, so read it from the table.
        supabaseClient.from("class_members").select("student_id, can_announcements").eq("class_id", cls.id)
    ]);
    const data = results[0].data;
    const error = results[0].error || results[1].error;

    if (openClass !== cls || !document.getElementById("officer-list")) {
        return;
    }

    list.setAttribute("aria-busy", "false");

    if (error) {
        list.innerHTML = classState("error", "users", "Could not load the class list", "Check your connection and try again.",
            `<button type="button" class="ghost" data-tab="officers">Try again</button>`);
        return;
    }

    const announcers = results[1].data
        .filter(function (m) { return m.can_announcements; })
        .map(function (m) { return m.student_id; });
    const officers = data.filter(function (s) { return s.is_officer; }).length;
    document.getElementById("officer-count").textContent = classPlural(data.length, "student") + " · " + classPlural(officers, "officer");

    if (!data.length) {
        list.innerHTML = classState("empty", "users", "No students yet", "Students appear here after they join with the class code.",
            `<button type="button" class="ghost" data-copy-code="${safeAttr(cls.code)}">${classIcon("copy")}Copy class code</button>`);
        return;
    }

    list.innerHTML = `<div class="officer-rows">${data.map(function (student) {
        const name = String(student.full_name || "Student");
        const id = safeAttr(student.student_id);
        return `
            <div class="officer-row${student.is_officer ? " is-officer" : ""}" data-officer-row data-name="${safeAttr(name.toLowerCase())}">
                <div class="att-who">
                    <span class="mini-avatar" aria-hidden="true">${safe(classInitials(name))}</span>
                    <div><strong>${safe(name)}</strong><span class="hint">${student.section ? safe(student.section) : "No section"}</span></div>
                </div>
                <div class="officer-controls">
                    <label class="check"><input type="checkbox" data-f="is_officer"${student.is_officer ? " checked" : ""}> Officer</label>
                    <input type="text" data-f="officer_title" value="${safeAttr(student.officer_title || "")}" placeholder="Title, e.g. President" aria-label="Officer title for ${safeAttr(name)}" maxlength="40">
                    <label class="check"><input type="checkbox" data-f="can_attendance"${student.can_attendance ? " checked" : ""}> Takes attendance</label>
                    <label class="check"><input type="checkbox" data-f="can_assignments"${student.can_assignments ? " checked" : ""}> Posts tasks</label>
                    <label class="check"><input type="checkbox" data-f="can_announcements"${announcers.indexOf(student.student_id) !== -1 ? " checked" : ""}> Posts announcements</label>
                    <button type="button" class="ghost" data-save-officer="${id}" aria-label="Save settings for ${safeAttr(name)}">Save</button>
                </div>
            </div>
        `;
    }).join("")}</div>`;
}


function tabTeachers() {
    const box = document.getElementById("class-tab");

    box.innerHTML = `
        ${sectionHead("Teachers", "Co-teachers can see this class, post tasks and take attendance. Add them by their account email.")}
        <section class="panel">
            <form id="cot-form" class="grid-form cw-inline-form">
                <input type="email" id="cot-email" placeholder="Teacher email" required>
                <button type="submit">${classIcon("plus")}Add teacher</button>
            </form>
            <p id="cot-status" class="status" role="status"></p>
            <div id="cot-list" aria-busy="true">${classSkeleton("rows", 2)}</div>
        </section>
    `;

    document.getElementById("cot-form").addEventListener("submit", addCoTeacher);
    loadCoTeachers();
}

async function addCoTeacher(event) {
    event.preventDefault();

    const button = event.target.querySelector('button[type="submit"]');
    setBusy(button, true, "Adding...");

    const { error } = await supabaseClient.rpc("add_co_teacher", {
        p_class: openClass.id,
        p_email: field("cot-email")
    });

    setBusy(button, false);

    if (error) {
        showStatus("cot-status", error.message, true);
        return;
    }

    document.getElementById("cot-form").reset();
    showStatus("cot-status", "", false);
    toast("Teacher added.", false);
    loadCoTeachers();
}

async function loadCoTeachers() {
    const list = document.getElementById("cot-list");
    const cls = openClass;

    const { data, error } = await supabaseClient.rpc("class_teacher_list", { p_class: cls.id });

    if (openClass !== cls || !document.getElementById("cot-list")) {
        return;
    }

    list.setAttribute("aria-busy", "false");

    if (error) {
        list.innerHTML = classState("error", "teacher", "Could not load teachers", "Check your connection and try again.",
            `<button type="button" class="ghost" data-tab="teachers">Try again</button>`);
        return;
    }

    list.innerHTML = `<ul class="teacher-list">${data.map(function (row) {
        const name = String(row.full_name || "Teacher");
        return `
            <li>
                <span class="mini-avatar" aria-hidden="true">${safe(classInitials(name))}</span>
                <div><strong>${safe(name)}</strong><span class="hint">${row.is_owner ? "Owner" : "Co-teacher"}</span></div>
                ${row.is_owner
                    ? `<span class="badge approved">Owner</span>`
                    : `<button type="button" class="danger" data-remove-cot="${safeAttr(row.teacher_id)}" aria-label="Remove ${safeAttr(name)} from this class">Remove</button>`}
            </li>
        `;
    }).join("")}</ul>`;
}


function toggleAnnForm(open) {
    const form = document.getElementById("cw-ann-form");
    const button = document.getElementById("cw-ann-toggle");

    if (!form || !button) {
        return;
    }

    const show = open === undefined ? form.hidden : open;
    form.hidden = !show;
    button.setAttribute("aria-expanded", String(show));

    if (show) {
        document.getElementById("cw-ann-title").focus();
    }
}

async function loadClassAnnouncements() {
    const cls = openClass;
    const box = document.getElementById("cw-ann-list");

    if (!box) {
        return;
    }

    const { data, error } = await supabaseClient
        .from("announcements")
        .select("*")
        .eq("class_id", cls.id)
        .order("pinned", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(20);

    const list = document.getElementById("cw-ann-list");
    if (openClass !== cls || !list) {
        return;
    }

    list.setAttribute("aria-busy", "false");

    if (error) {
        list.innerHTML = classState("error", "news", "Could not load announcements", "Check your connection and try again.",
            `<button type="button" class="ghost" data-cw-ann-retry>Try again</button>`);
        return;
    }

    if (!data.length) {
        list.innerHTML = classState("empty", "news", "No announcements yet",
            classAccess.post ? "Use Add to post an update for this class." : "Updates for this class will appear here.", "");
        return;
    }

    list.innerHTML = data.map(function (row) {
        const canRemove = row.created_by === currentUserId || currentRole === "teacher";
        return `
            <article class="cw-ann${row.pinned ? " pinned" : ""}">
                <div class="cw-ann-top">
                    <span class="cw-ann-icon">${classIcon("news")}</span>
                    <div>
                        <h4>${safe(row.title)}</h4>
                        <span class="hint">${classNiceDate(String(row.created_at).slice(0, 10))}${row.author_name ? " · " + safe(row.author_name) : ""}</span>
                    </div>
                    ${canRemove ? `<button type="button" class="icon-btn remove" data-cw-ann-del="${safeAttr(row.id)}" aria-label="Remove announcement ${safeAttr(row.title)}" title="Remove">${classIcon("trash")}</button>` : ""}
                </div>
                ${row.pinned ? `<span class="badge new">Pinned</span>` : ""}
                <p>${safe(row.body)}</p>
            </article>
        `;
    }).join("");
}

async function postClassAnnouncement(event) {
    event.preventDefault();

    const title = field("cw-ann-title");
    const body = field("cw-ann-body");

    if (!title || !body) {
        showStatus("cw-ann-status", "Please add a title and a message.", true);
        return;
    }

    const button = event.target.querySelector('button[type="submit"]');
    setBusy(button, true, "Posting...");

    const { error } = await supabaseClient.from("announcements").insert({
        title: title,
        body: body,
        class_id: openClass.id,
        pinned: false,
        created_by: currentUserId,
        author_name: currentProfile.full_name
    });

    setBusy(button, false);

    if (error) {
        showStatus("cw-ann-status", "Could not post the announcement. Please try again.", true);
        return;
    }

    event.target.reset();
    showStatus("cw-ann-status", "", false);
    toggleAnnForm(false);
    toast("Announcement posted.", false);
    loadClassAnnouncements();
}


document.addEventListener("click", async function (event) {
    if (currentPage !== "classes") {
        return;
    }

    const target = event.target;

    const copy = target.closest("[data-copy-code]");
    if (copy) {
        copyClassCode(copy.dataset.copyCode);
        return;
    }

    const del = target.closest("[data-delete-class]");
    if (del) {
        const cls = classCache.find(function (c) { return c.id === del.dataset.deleteClass; });
        if (!cls || !await askConfirm("Delete the class \"" + cls.name + "\"? Its tasks, attendance and members will be removed. This cannot be undone.")) {
            return;
        }
        del.disabled = true;
        const { error } = await supabaseClient.from("classes").delete().eq("id", cls.id);
        del.disabled = false;
        if (error) {
            toast("Could not delete the class. Please try again.");
            return;
        }
        toast("Class \"" + cls.name + "\" deleted.", false);
        if (openClass && openClass.id === cls.id) {
            renderClasses();
        } else {
            loadClassList();
        }
        return;
    }

    const newCode = target.closest("[data-new-code]");
    if (newCode) {
        if (!await askConfirm("Make a new class code? The old code will stop working for new students.")) {
            return;
        }
        for (let attempt = 0; attempt < 4; attempt++) {
            const code = makeCode();
            const { error } = await supabaseClient
                .from("classes")
                .update({ code: code })
                .eq("id", newCode.dataset.newCode);

            if (!error) {
                const cls = classCache.find(function (c) { return c.id === newCode.dataset.newCode; });
                if (cls) {
                    cls.code = code;
                }
                const label = document.getElementById("cw-code");
                const copyButton = document.getElementById("cw-copy");
                if (label) {
                    label.textContent = code;
                }
                if (copyButton) {
                    copyButton.dataset.copyCode = code;
                }
                toast("New class code: " + code + ". The old code no longer works.", false);
                return;
            }

            if (error.code !== "23505") {
                break;
            }
        }
        toast("Could not create a new code. Please try again.");
        return;
    }

    if (target.closest("[data-class-jump]")) {
        document.getElementById("class-panel").scrollIntoView({ behavior: "smooth" });
        return;
    }

    if (target.closest("[data-class-retry]")) {
        loadClassList();
        return;
    }

    if (target.closest("[data-class-form-open]")) {
        toggleClassForm(true);
        return;
    }

    if (target.closest("[data-class-clear]")) {
        classQuery = "";
        classFilter = "all";
        document.getElementById("class-search").value = "";
        document.querySelectorAll("[data-class-filter]").forEach(function (chip) {
            chip.classList.toggle("active", chip.dataset.classFilter === "all");
            chip.setAttribute("aria-pressed", String(chip.dataset.classFilter === "all"));
        });
        drawClassGrid();
        return;
    }

    const filter = target.closest("[data-class-filter]");
    if (filter) {
        classFilter = filter.dataset.classFilter;
        document.querySelectorAll("[data-class-filter]").forEach(function (chip) {
            const on = chip === filter;
            chip.classList.toggle("active", on);
            chip.setAttribute("aria-pressed", String(on));
        });
        drawClassGrid();
        return;
    }

    if (target.closest("[data-classes-back]")) {
        renderClasses();
        return;
    }

    const taskFilter = target.closest("[data-ctask-filter]");
    if (taskFilter) {
        classTaskFilter = taskFilter.dataset.ctaskFilter;
        document.querySelectorAll("[data-ctask-filter]").forEach(function (chip) {
            const on = chip === taskFilter;
            chip.classList.toggle("active", on);
            chip.setAttribute("aria-pressed", String(on));
        });
        drawAssignments();
        return;
    }

    if (target.closest("[data-ctask-clear]")) {
        classTaskFilter = "all";
        classTaskQuery = "";
        document.getElementById("task-search").value = "";
        document.querySelectorAll("[data-ctask-filter]").forEach(function (chip) {
            const on = chip.dataset.ctaskFilter === "all";
            chip.classList.toggle("active", on);
            chip.setAttribute("aria-pressed", String(on));
        });
        drawAssignments();
        return;
    }

    if (target.closest("[data-task-form-open]")) {
        toggleTaskForm(true);
        return;
    }

    if (target.closest("[data-task-form-close]")) {
        document.getElementById("assign-form").reset();
        toggleTaskForm(false);
        return;
    }

    if (target.closest("[data-att-all]")) {
        document.querySelectorAll('#att-list .att-row input[value="Present"]').forEach(function (input) {
            input.checked = true;
        });
        updateAttendanceSummary();
        showStatus("att-status", "Everyone is marked present. Save to keep it.", false);
        return;
    }

    if (target.closest("[data-cw-ann-cancel]")) {
        document.getElementById("cw-ann-form").reset();
        showStatus("cw-ann-status", "", false);
        toggleAnnForm(false);
        return;
    }

    if (target.closest("[data-cw-ann-retry]")) {
        loadClassAnnouncements();
        return;
    }

    const annDel = target.closest("[data-cw-ann-del]");
    if (annDel) {
        if (!await askConfirm("Remove this announcement?")) {
            return;
        }
        const { error } = await supabaseClient.from("announcements").delete().eq("id", annDel.dataset.cwAnnDel);
        if (error) {
            toast("Could not remove it. You can only remove announcements you are allowed to manage.");
            return;
        }
        toast("Announcement removed.", false);
        loadClassAnnouncements();
        return;
    }

    const tab = target.closest("[data-tab]");
    if (tab) {
        if (tab.dataset.taskPreset) {
            classTaskFilter = tab.dataset.taskPreset;
            classTaskQuery = "";
        }
        if (tab.dataset.tab === "assignments" && tab.hasAttribute("data-task-new")) {
            classSection = "assignments";
            showTab("assignments");
            toggleTaskForm(true);
            return;
        }
        showTab(tab.dataset.tab);
        if (tab.closest(".cw-menu") === null) {
            document.getElementById("class-tab").focus({ preventScroll: true });
        }
        return;
    }

    const remove = target.closest("[data-cdel]");
    if (remove) {
        if (!await askConfirm("Remove this task? This cannot be undone.")) {
            return;
        }

        const { error } = await supabaseClient.from(remove.dataset.cdel).delete().eq("id", remove.dataset.id);

        if (error) {
            toast("Could not remove it. Please try again.");
            return;
        }

        toast("Task removed.", false);
        loadAssignments(true);
        return;
    }

    const save = target.closest("[data-save-officer]");
    if (save) {
        const row = save.closest("[data-officer-row]");
        const get = function (name) {
            return row.querySelector('[data-f="' + name + '"]');
        };

        setBusy(save, true, "Saving...");

        const { data: saved, error } = await supabaseClient
            .from("class_members")
            .update({
                is_officer: get("is_officer").checked,
                officer_title: get("officer_title").value.trim(),
                can_attendance: get("can_attendance").checked,
                can_assignments: get("can_assignments").checked,
                can_announcements: get("can_announcements").checked
            })
            .eq("class_id", openClass.id)
            .eq("student_id", save.dataset.saveOfficer)
            .select("student_id");

        setBusy(save, false);

        // RLS can block an update without an error, leaving zero rows changed.
        if (error || !saved || !saved.length) {
            showStatus("officer-status", "Could not save. Please try again.", true);
            return;
        }

        row.classList.toggle("is-officer", get("is_officer").checked);
        showStatus("officer-status", "", false);
        toast("Officer settings saved.", false);
        return;
    }

    const cot = target.closest("[data-remove-cot]");
    if (cot) {
        if (!await askConfirm("Remove this teacher from the class?")) {
            return;
        }

        const { error } = await supabaseClient
            .from("class_teachers")
            .delete()
            .eq("class_id", openClass.id)
            .eq("teacher_id", cot.dataset.removeCot);

        if (error) {
            toast("Could not remove the teacher. Please try again.");
            return;
        }

        toast("Teacher removed.", false);
        loadCoTeachers();
        return;
    }

    const open = target.closest("[data-open-class]");
    if (open && !target.closest("a, input, select, textarea")) {
        openClassDetail(open.dataset.openClass);
    }
});
