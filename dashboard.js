function showPage(page) {

    const content = document.getElementById("main-content");

    console.log("Clicked:", page);

    if (page === "dashboard") {
        showDashboard();
    }
    else if (page === "todo") {
        showTodoList();
    }

    else if (page === "classes") {
        content.innerHTML = `
            <h2>Join a Class</h2>
            <p>Enter the class code given to you by your teacher.</p>

            <form id="class-form">
                <input
                    type="text"
                    id="class-code"
                    placeholder="Enter class code"
                >
                <button type="submit">Join Class</button>
            </form>

            <p id="class-message"></p>
        `;

        document.getElementById("class-form")
            .addEventListener("submit", function(event) {
                event.preventDefault();
                checkClassCode();
            });
    }

    else if (page === "schedules") {
        showScheduleWidget();
    }

    else if (page === "notes") {
        content.innerHTML = `
            <h2>Notes Wall</h2>
            <p>Here you can view and create notes.</p>
        `;
    }

    else if (page === "study-tools") {
    showStudyTools();
}

    else if (page === "lost-and-found") {
        content.innerHTML = `
            <h2>Lost and Found</h2>
            <p>Here you can view lost and found items.</p>
        `;
    }

    else if (page === "reports") {
        content.innerHTML = `
            <h2>Reports and Suggestions</h2>
            <p>Here you can submit reports and suggestions.</p>
        `;
    }

    else if (page === "calendar") {
        showCalendar();
    }

    else if (page === "settings") {
        content.innerHTML = `
            <h2>Settings</h2>
            <p>Here you can change your settings.</p>
        `;
    }
}




function showDashboard() {
    const content = document.getElementById("main-content");

    content.innerHTML = `
        <div class="dashboard-container">

            <div class="dashboard-welcome">
                <h2>Welcome to Your School Portal!</h2>
                <p>Your academic activities at a glance.</p>
            </div>

            <div class="dashboard-layout">

                <div class="dashboard-left">

                    <section class="dashboard-panel todo-panel">
                        <h2>📝 My To-Do List</h2>
                        <p>Keep track of your school tasks.</p>

                        <div class="todo-input">
                            <input
                                type="text"
                                id="taskInput"
                                placeholder="Enter a new task..."
                            >

                            <input
                                type="date"
                                id="taskDeadline"
                            >

                            <button id="addTaskBtn">Add Task</button>
                        </div>

                        <div class="todo-summary">
                            <div>
                                <h3 id="totalTasks">0</h3>
                                <p>Total</p>
                            </div>
                            <div>
                                <h3 id="completedTasks">0</h3>
                                <p>Completed</p>
                            </div>
                            <div>
                                <h3 id="pendingTasks">0</h3>
                                <p>Pending</p>
                            </div>
                        </div>

                        <div class="todo-filters">

    <button class="active" data-filter="all">
        All
    </button>

    <button data-filter="active">
        Active
    </button>

    <button data-filter="overdue">
        Overdue
    </button>

    <button data-filter="completed">
        Completed
    </button>

</div>
<ul id="taskList"></ul>

<p id="emptyMessage">
    No tasks yet. Add your first task!
</p>

</section>

<section class="dashboard-panel cork-panel">
                        <h2>📌 My Cork Board</h2>
                        <p>Keep important notes and reminders.</p>

                        <input
                            type="text"
                            id="noteTitle"
                            placeholder="Note title"
                        >

                        <textarea
                            id="noteContent"
                            placeholder="Write your note or reminder..."
                            rows="3"
                        ></textarea>

                        <button id="addNoteBtn">Add Note</button>

                        <div id="cork-notes"></div>
                    </section>

                    <div id="dashboard-schedule"></div>

<section class="dashboard-panel dashboard-study-panel">
    <h2>📚 Flashcards & Quiz Generator</h2>
    <p>Create flashcards and practice with quizzes.</p>

    <button
        type="button"
        class="study-dashboard-btn"
        onclick="showPage('study-tools')"
    >
        Open Study Tools
    </button>
</section>

                </div>

                <div class="dashboard-right">

                    <section class="dashboard-panel dashboard-calendar-panel">
                        <h2>📅 My Calendar</h2>
                        <p>View your meetings and events.</p>

                        <div id="dashboard-calendar"></div>

                        <div class="dashboard-event-form">
                            <h3>Add an Event</h3>

                            <input
                                type="text"
                                id="dashboard-event-title"
                                placeholder="Event or meeting title"
                            >

                            <input
                                type="date"
                                id="dashboard-event-date"
                            >

                            <input
                                type="time"
                                id="dashboard-event-time"
                            >

                            <textarea
                                id="dashboard-event-description"
                                placeholder="Description (optional)"
                                rows="2"
                            ></textarea>

                            <button id="dashboard-add-event">
                                Add Event
                            </button>
                        </div>
                    </section>

                    <section class="dashboard-panel activities-panel">
                        <h2>📋 Upcoming Activities</h2>
                        <p>Meetings, events, and deadlines.</p>

                        <div id="dashboard-upcoming-activities"></div>
                    </section>

                </div>

            </div>
        </div>
    `;

    document.getElementById("dashboard-event-date").value =
        selectedCalendarDate;

    document.getElementById("addTaskBtn")
        .addEventListener("click", addTask);

    document.getElementById("taskInput")
        .addEventListener("keypress", function(event) {
            if (event.key === "Enter") addTask();
        });

    document.querySelectorAll(".todo-filters button")
        .forEach(button => {
            button.addEventListener("click", function() {
                document.querySelector(
                    ".todo-filters button.active"
                )?.classList.remove("active");

                this.classList.add("active");
                currentFilter = this.dataset.filter;

                displayTasks();
            });
        });

    document.getElementById("addNoteBtn")
        .addEventListener("click", addCorkNote);

    document.getElementById("dashboard-add-event")
        .addEventListener("click", addDashboardEvent);

    displayTasks();
    displayCorkNotes();
    renderDashboardCalendar();
    renderDashboardActivities();
    renderDashboardSchedule();
}



let corkNotes = JSON.parse(
    localStorage.getItem("schoolCorkNotes") || "[]"
);

function saveCorkNotes() {
    localStorage.setItem(
        "schoolCorkNotes",
        JSON.stringify(corkNotes)
    );
}

function addCorkNote() {
    const title = document.getElementById("noteTitle").value.trim();
    const content = document.getElementById("noteContent").value.trim();

    if (!title || !content) {
        alert("Please enter a note title and message.");
        return;
    }

    corkNotes.push({
        id: Date.now(),
        title,
        content
    });

    saveCorkNotes();

    document.getElementById("noteTitle").value = "";
    document.getElementById("noteContent").value = "";

    displayCorkNotes();
}

function displayCorkNotes() {
    const container = document.getElementById("cork-notes");

    if (!container) return;

    container.innerHTML = corkNotes.length
        ? corkNotes.map(note => `
            <div class="cork-note">
                <h3>${escapeText(note.title)}</h3>
                <p>${escapeText(note.content)}</p>

                <button onclick="editCorkNote(${note.id})">Edit</button>
                <button onclick="deleteCorkNote(${note.id})">Delete</button>
            </div>
        `).join("")
        : "<p>No notes yet. Add your first reminder!</p>";
}

function editCorkNote(id) {
    const note = corkNotes.find(item => item.id === id);

    if (!note) return;

    const newTitle = prompt("Edit note title:", note.title);
    if (newTitle === null || !newTitle.trim()) return;

    const newContent = prompt("Edit note:", note.content);
    if (newContent === null || !newContent.trim()) return;

    note.title = newTitle.trim();
    note.content = newContent.trim();

    saveCorkNotes();
    displayCorkNotes();
}

function deleteCorkNote(id) {
    if (!confirm("Delete this note?")) return;

    corkNotes = corkNotes.filter(note => note.id !== id);

    saveCorkNotes();
    displayCorkNotes();
}



function renderDashboardCalendar() {
    const container = document.getElementById("dashboard-calendar");

    if (!container) return;

    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const monthName = calendarMonth.toLocaleString("default", {
        month: "long",
        year: "numeric"
    });

    const firstDay = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();

    const startingDay = (firstDay.getDay() + 6) % 7;

    let html = `
        <div class="dashboard-calendar-navigation">
            <button onclick="changeDashboardMonth(-1)">‹</button>
            <h3>${monthName}</h3>
            <button onclick="changeDashboardMonth(1)">›</button>
        </div>

        <div class="dashboard-calendar-grid">
    `;

    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        .forEach(day => {
            html += `<div class="dashboard-calendar-weekday">${day}</div>`;
        });

    for (let i = 0; i < startingDay; i++) {
        html += `<div class="dashboard-calendar-day empty"></div>`;
    }

    for (let day = 1; day <= totalDays; day++) {
        const date = new Date(year, month, day);
        const dateString = getLocalDateString(date);

        const isToday =
            dateString === getLocalDateString(new Date());

        const isSelected =
            dateString === selectedCalendarDate;

        const hasEvents = calendarEvents.some(
            event => event.date === dateString
        );

        html += `
            <button
                class="dashboard-calendar-day
                    ${isToday ? "today" : ""}
                    ${isSelected ? "selected-day" : ""}
                    ${hasEvents ? "has-events" : ""}"
                onclick="selectDashboardDate('${dateString}')"
            >
                ${day}
                ${hasEvents ? '<span class="calendar-dot"></span>' : ""}
            </button>
        `;
    }

    html += `</div>`;

    container.innerHTML = html;
}

function changeDashboardMonth(direction) {
    calendarMonth.setMonth(calendarMonth.getMonth() + direction);

    renderDashboardCalendar();
}

function selectDashboardDate(date) {
    selectedCalendarDate = date;

    document.getElementById("dashboard-event-date").value = date;

    renderDashboardCalendar();
}

function addDashboardEvent() {
    const title = document.getElementById("dashboard-event-title")
        .value.trim();

    const date = document.getElementById("dashboard-event-date").value;

    const time = document.getElementById("dashboard-event-time").value;

    const description = document.getElementById(
        "dashboard-event-description"
    ).value.trim();

    if (!title || !date) {
        alert("Please enter an event title and date.");
        return;
    }

    calendarEvents.push({
        id: Date.now(),
        title,
        date,
        time,
        description,
        completed: false
    });

    selectedCalendarDate = date;

    const parts = date.split("-").map(Number);
    calendarMonth = new Date(parts[0], parts[1] - 1, 1);

    saveCalendarEvents();

    document.getElementById("dashboard-event-title").value = "";
    document.getElementById("dashboard-event-time").value = "";
    document.getElementById("dashboard-event-description").value = "";

    renderDashboardCalendar();
    renderDashboardActivities();
}

function toggleDashboardEvent(id) {
    const event = calendarEvents.find(item => item.id === id);

    if (!event) return;

    event.completed = !event.completed;

    saveCalendarEvents();
    renderDashboardActivities();
    renderDashboardCalendar();
}

function editDashboardEvent(id) {
    const event = calendarEvents.find(item => item.id === id);

    if (!event) return;

    const newTitle = prompt("Edit event title:", event.title);
    if (newTitle === null || !newTitle.trim()) return;

    const newDate = prompt("Edit date (YYYY-MM-DD):", event.date);
    if (newDate === null) return;

    const parts = newDate.split("-").map(Number);
    const checkDate = new Date(parts[0], parts[1] - 1, parts[2]);

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(newDate) ||
        checkDate.getFullYear() !== parts[0] ||
        checkDate.getMonth() !== parts[1] - 1 ||
        checkDate.getDate() !== parts[2]
    ) {
        alert("Please enter a valid date.");
        return;
    }

    event.title = newTitle.trim();
    event.date = newDate;

    saveCalendarEvents();

    renderDashboardCalendar();
    renderDashboardActivities();
}

function deleteDashboardEvent(id) {
    if (!confirm("Delete this event?")) return;

    calendarEvents = calendarEvents.filter(
        event => event.id !== id
    );

    saveCalendarEvents();

    renderDashboardCalendar();
    renderDashboardActivities();
}



function renderDashboardActivities() {
    const container = document.getElementById(
        "dashboard-upcoming-activities"
    );

    if (!container) return;

    const today = getLocalDateString(new Date());

    const sortedEvents = [...calendarEvents].sort((a, b) => {
        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1;
        }

        if (a.date !== b.date) {
            return a.date.localeCompare(b.date);
        }

        return (a.time || "").localeCompare(b.time || "");
    });

    container.innerHTML = sortedEvents.length
        ? sortedEvents.map(event => {
            const overdue = event.date < today && !event.completed;

            return `
                <div class="dashboard-activity
                    ${event.completed ? "activity-completed" : ""}
                    ${overdue ? "activity-overdue" : ""}">

                    <label class="activity-check">
                        <input
                            type="checkbox"
                            ${event.completed ? "checked" : ""}
                            onchange="toggleDashboardEvent(${event.id})"
                        >
                        <span>
                            ${escapeText(event.title)}
                        </span>
                    </label>

                    <p>
                        ${escapeText(event.date)}
                        ${event.time ? " · " + escapeText(event.time) : ""}
                    </p>

                    ${event.description
                        ? `<p>${escapeText(event.description)}</p>`
                        : ""
                    }

                    ${overdue ? "<small>Overdue</small>" : ""}
                    ${event.completed ? "<small>Completed</small>" : ""}

                    <div class="activity-actions">
                        <button onclick="editDashboardEvent(${event.id})">
                            Edit
                        </button>

                        <button onclick="deleteDashboardEvent(${event.id})">
                            Delete
                        </button>
                    </div>
                </div>
            `;
        }).join("")
        : "<p>No activities yet. Add an event to your calendar!</p>";
}



function renderDashboardSchedule() {
    const container = document.getElementById("dashboard-schedule");

    if (!container) return;

    const today = new Date();
    const tomorrow = new Date(today);

    tomorrow.setDate(today.getDate() + 1);

    const todayName = weekdays[today.getDay()];
    const tomorrowName = weekdays[tomorrow.getDay()];

    const upcomingSchedules = classSchedules
        .filter(schedule =>
            schedule.day === todayName ||
            schedule.day === tomorrowName
        )
        .map(schedule => ({
            ...schedule,
            dayLabel: schedule.day === todayName ? "Today" : "Tomorrow"
        }))
        .sort((a, b) => {
            if (a.dayLabel !== b.dayLabel) {
                return a.dayLabel === "Today" ? -1 : 1;
            }

            return a.start.localeCompare(b.start);
        });

    if (!upcomingSchedules.length) {
        container.innerHTML = "";
        return;
    }

    container.innerHTML = `
        <section class="dashboard-panel schedule-panel">
            <h2>🕒 Class Schedule</h2>
            <p>Your classes for today and tomorrow.</p>

            ${upcomingSchedules.map(schedule => `
                <div class="dashboard-class-item">
                    <div>
                        <strong>${escapeText(schedule.subject)}</strong>
                        <p>${escapeText(schedule.dayLabel)} ·
                            ${escapeText(schedule.start)} -
                            ${escapeText(schedule.end)}
                        </p>
                        <p>${escapeText(schedule.room || "Room not specified")}</p>
                    </div>
                </div>
            `).join("")}

            <button onclick="showPage('schedules')">
                Manage Full Schedule
            </button>
        </section>
    `;
}



let classSchedules = JSON.parse(
    localStorage.getItem("schoolClassSchedules") || "[]"
);

const weekdays = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
];

function saveClassSchedules() {
    localStorage.setItem(
        "schoolClassSchedules",
        JSON.stringify(classSchedules)
    );
}

function showScheduleWidget() {
    const content = document.getElementById("main-content");

    content.innerHTML = `
        <div class="schedule-widget">

            <h2>My Class Schedule</h2>
            <p>View your current and upcoming classes.</p>

            <div class="schedule-highlight">
                <h3>Current Class</h3>
                <div id="current-class">
                    Checking your schedule...
                </div>
            </div>

            <div class="schedule-highlight upcoming-highlight">
                <h3>Next Upcoming Class</h3>
                <div id="next-class">
                    Checking your schedule...
                </div>
            </div>

            <div class="schedule-form">
                <h3>Add a Class</h3>

                <input
                    type="text"
                    id="class-subject"
                    placeholder="Subject name"
                >

                <select id="class-day">
                    <option value="">Select day</option>
                    <option>Monday</option>
                    <option>Tuesday</option>
                    <option>Wednesday</option>
                    <option>Thursday</option>
                    <option>Friday</option>
                    <option>Saturday</option>
                    <option>Sunday</option>
                </select>

                <input
                    type="time"
                    id="class-start"
                >

                <input
                    type="time"
                    id="class-end"
                >

                <input
                    type="text"
                    id="class-room"
                    placeholder="Room or location (optional)"
                >

                <button id="add-class-btn">Add Class</button>
            </div>

            <div class="daily-schedule">
                <h3>Today's Classes</h3>
                <div id="today-classes"></div>
            </div>

            <div class="all-schedules">
                <h3>Weekly Schedule</h3>
                <div id="all-classes"></div>
            </div>

        </div>
    `;

    document.getElementById("add-class-btn")
        .addEventListener("click", addClassSchedule);

    displayClassSchedule();
}

function getMinutes(time) {
    const parts = time.split(":").map(Number);
    return parts[0] * 60 + parts[1];
}

function getScheduleStatus(schedule, day, now) {
    if (schedule.day !== day) return "other";

    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const start = getMinutes(schedule.start);
    const end = getMinutes(schedule.end);

    if (currentMinutes >= start && currentMinutes < end) {
        return "current";
    }

    if (start > currentMinutes) {
        return "upcoming";
    }

    return "finished";
}

function displayClassSchedule() {
    const now = new Date();
    const today = weekdays[now.getDay()];

    const currentClass = classSchedules.find(schedule =>
        getScheduleStatus(schedule, today, now) === "current"
    );

    const upcomingClasses = [];

    for (let offset = 0; offset < 7; offset++) {
        const date = new Date(now);
        date.setDate(now.getDate() + offset);

        const dayName = weekdays[date.getDay()];

        classSchedules.forEach(schedule => {
            if (schedule.day !== dayName) return;

            const startMinutes = getMinutes(schedule.start);
            const currentMinutes =
                now.getHours() * 60 + now.getMinutes();

            if (offset === 0 && startMinutes <= currentMinutes) {
                return;
            }

            upcomingClasses.push({
                ...schedule,
                daysAway: offset
            });
        });
    }

    upcomingClasses.sort((a, b) => {
        if (a.daysAway !== b.daysAway) {
            return a.daysAway - b.daysAway;
        }

        return a.start.localeCompare(b.start);
    });

    const nextClass = upcomingClasses[0];

    document.getElementById("current-class").innerHTML =
        currentClass
        ? `
            <h4>${escapeText(currentClass.subject)}</h4>
            <p>${currentClass.start} - ${currentClass.end}</p>
            <p>${escapeText(currentClass.room || "Room not specified")}</p>
            <span class="schedule-status">In Progress</span>
        `
        : "<p>You don't have a class right now.</p>";

    document.getElementById("next-class").innerHTML =
        nextClass
        ? `
            <h4>${escapeText(nextClass.subject)}</h4>
            <p>${escapeText(nextClass.day)} · ${nextClass.start} - ${nextClass.end}</p>
            <p>${escapeText(nextClass.room || "Room not specified")}</p>
            <p>${nextClass.daysAway === 0
                ? "Coming up today"
                : nextClass.daysAway === 1
                    ? "Coming up tomorrow"
                    : `In ${nextClass.daysAway} days`
            }</p>
        `
        : "<p>No upcoming classes found in the next 7 days.</p>";

    const todaysClasses = classSchedules
        .filter(schedule => schedule.day === today)
        .sort((a, b) => a.start.localeCompare(b.start));

    document.getElementById("today-classes").innerHTML =
        todaysClasses.length
        ? todaysClasses.map(schedule => {
            const status = getScheduleStatus(schedule, today, now);

            return `
                <div class="schedule-item ${status === "current" ? "active-class" : ""}">
                    <div>
                        <h4>${escapeText(schedule.subject)}</h4>
                        <p>${schedule.start} - ${schedule.end}</p>
                        <p>${escapeText(schedule.room || "Room not specified")}</p>
                    </div>
                    <span>${status === "current"
                        ? "Now"
                        : status === "finished"
                            ? "Finished"
                            : "Upcoming"
                    }</span>
                </div>
            `;
        }).join("")
        : "<p>No classes scheduled for today.</p>";

    document.getElementById("all-classes").innerHTML =
        classSchedules.length
        ? weekdays.slice(1).concat("Sunday").map(day => {
            const dayClasses = classSchedules
                .filter(schedule => schedule.day === day)
                .sort((a, b) => a.start.localeCompare(b.start));

            if (!dayClasses.length) return "";

            return `
                <div class="weekly-day">
                    <h4>${day}</h4>
                    ${dayClasses.map(schedule => `
                        <div class="schedule-item">
                            <div>
                                <strong>${escapeText(schedule.subject)}</strong>
                                <p>${schedule.start} - ${schedule.end}</p>
                                <p>${escapeText(schedule.room || "Room not specified")}</p>
                            </div>

                            <div class="schedule-actions">
                                <button onclick="editClassSchedule(${schedule.id})">
                                    Edit
                                </button>
                                <button onclick="deleteClassSchedule(${schedule.id})">
                                    Delete
                                </button>
                            </div>
                        </div>
                    `).join("")}
                </div>
            `;
        }).join("")
        : "<p>No classes have been added yet.</p>";
}

function addClassSchedule() {
    const subject = document.getElementById("class-subject").value.trim();
    const day = document.getElementById("class-day").value;
    const start = document.getElementById("class-start").value;
    const end = document.getElementById("class-end").value;
    const room = document.getElementById("class-room").value.trim();

    if (!subject || !day || !start || !end) {
        alert("Please complete the subject, day, and class times.");
        return;
    }

    if (getMinutes(end) <= getMinutes(start)) {
        alert("The end time must be later than the start time.");
        return;
    }

    classSchedules.push({
        id: Date.now(),
        subject,
        day,
        start,
        end,
        room
    });

    saveClassSchedules();
    showScheduleWidget();
}

function editClassSchedule(id) {
    const schedule = classSchedules.find(item => item.id === id);

    if (!schedule) return;

    const newSubject = prompt("Edit subject:", schedule.subject);
    if (newSubject === null) return;

    if (!newSubject.trim()) {
        alert("Subject cannot be empty.");
        return;
    }

    const newStart = prompt("New start time (HH:MM):", schedule.start);
    if (newStart === null) return;

    const newEnd = prompt("New end time (HH:MM):", schedule.end);
    if (newEnd === null) return;

    const newDay = prompt(
        "New day (Monday, Tuesday, etc.):",
        schedule.day
    );

    if (newDay === null) return;

    const matchingDay = weekdays.find(
        day => day.toLowerCase() === newDay.trim().toLowerCase()
    );

    if (
        !matchingDay ||
        !/^\d{2}:\d{2}$/.test(newStart) ||
        !/^\d{2}:\d{2}$/.test(newEnd) ||
        getMinutes(newEnd) <= getMinutes(newStart)
    ) {
        alert("Please enter a valid day and class time.");
        return;
    }

    schedule.subject = newSubject.trim();
    schedule.start = newStart;
    schedule.end = newEnd;
    schedule.day = matchingDay;

    saveClassSchedules();
    showScheduleWidget();
}

function deleteClassSchedule(id) {
    if (!confirm("Delete this class from your schedule?")) {
        return;
    }

    classSchedules = classSchedules.filter(
        schedule => schedule.id !== id
    );

    saveClassSchedules();
    showScheduleWidget();
}

let calendarEvents = JSON.parse(
    localStorage.getItem("schoolCalendarEvents") || "[]"
);

let calendarMonth = new Date();
calendarMonth.setDate(1);

let selectedCalendarDate = getLocalDateString(new Date());

function getLocalDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function showCalendar() {
    renderCalendar();
}

function renderCalendar() {
    const content = document.getElementById("main-content");

    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const monthName = calendarMonth.toLocaleString("default", {
        month: "long",
        year: "numeric"
    });

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const startingDay = (firstDay.getDay() + 6) % 7;

    const totalDays = lastDay.getDate();

    let calendarHTML = "";

    for (let i = 0; i < startingDay; i++) {
        calendarHTML += `<div class="calendar-day empty"></div>`;
    }

    for (let day = 1; day <= totalDays; day++) {
        const date = new Date(year, month, day);
        const dateString = getLocalDateString(date);

        const isToday =
            dateString === getLocalDateString(new Date());

        const isSelected =
            dateString === selectedCalendarDate;

        const dayEvents = calendarEvents.filter(
            event => event.date === dateString
        );

        calendarHTML += `
            <div class="calendar-day
                ${isToday ? "today" : ""}
                ${isSelected ? "selected-day" : ""}">

                <button class="calendar-date"
                    onclick="selectCalendarDate('${dateString}')">
                    ${day}
                </button>

                <div class="calendar-day-events">
                    ${dayEvents.map(event => `
                        <button class="calendar-event-chip"
                            onclick="editCalendarEvent(${event.id})">
                            ${escapeText(event.title)}
                        </button>
                    `).join("")}
                </div>
            </div>
        `;
    }

    const selectedEvents = calendarEvents
        .filter(event => event.date === selectedCalendarDate)
        .sort((a, b) => (a.time || "").localeCompare(b.time || ""));

    content.innerHTML = `
        <div class="calendar-app">

            <h2>My Personal Calendar</h2>
            <p>Organize your meetings, activities, and important events.</p>

            <div class="calendar-navigation">
                <button onclick="changeCalendarMonth(-1)">
                    &#10094; Previous
                </button>

                <h3>${monthName}</h3>

                <button onclick="changeCalendarMonth(1)">
                    Next &#10095;
                </button>
            </div>

            <div class="calendar-today-button">
                <button onclick="goToToday()">Today</button>
            </div>

            <div class="calendar-grid">

                <div class="calendar-weekday">Mon</div>
                <div class="calendar-weekday">Tue</div>
                <div class="calendar-weekday">Wed</div>
                <div class="calendar-weekday">Thu</div>
                <div class="calendar-weekday">Fri</div>
                <div class="calendar-weekday">Sat</div>
                <div class="calendar-weekday">Sun</div>

                ${calendarHTML}

            </div>

            

            <div class="selected-events">
                <h3>Events on ${selectedCalendarDate}</h3>

                ${
                    selectedEvents.length === 0
                    ? "<p>No events scheduled for this date.</p>"
                    : selectedEvents.map(event => `
                        <div class="calendar-event">
                            <h4>${escapeText(event.title)}</h4>
                            <p>${escapeText(event.time || "No time set")}</p>
                            <p>${escapeText(event.description || "")}</p>

                            <button onclick="editCalendarEvent(${event.id})">
                                Edit
                            </button>

                            <button onclick="deleteCalendarEvent(${event.id})">
                                Delete
                            </button>
                        </div>
                    `).join("")
                }
            </div>
<div class="calendar-form">
                <h3>Add New Event</h3>

                <p>Selected date: ${selectedCalendarDate}</p>

                <input type="text" id="event-title"
                    placeholder="Event title">

                <input type="date" id="event-date"
                    value="${selectedCalendarDate}">

                <input type="time" id="event-time">

                <textarea id="event-description"
                    placeholder="Event description"></textarea>

                <button id="add-event-btn">Add Event</button>
            </div>
        </div>
    `;

    document.getElementById("add-event-btn")
        .addEventListener("click", addCalendarEvent);
}

function changeCalendarMonth(direction) {
    calendarMonth.setMonth(
        calendarMonth.getMonth() + direction
    );

    renderCalendar();
}

function goToToday() {
    const today = new Date();

    calendarMonth = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    selectedCalendarDate = getLocalDateString(today);

    renderCalendar();
}

function selectCalendarDate(date) {
    selectedCalendarDate = date;
    renderCalendar();
}

function saveCalendarEvents() {
    localStorage.setItem(
        "schoolCalendarEvents",
        JSON.stringify(calendarEvents)
    );
}

function addCalendarEvent() {
    const title = document.getElementById("event-title").value.trim();
    const date = document.getElementById("event-date").value;
    const time = document.getElementById("event-time").value;

    const description =
        document.getElementById("event-description").value.trim();

    if (!title || !date) {
        alert("Please enter an event title and date.");
        return;
    }

    calendarEvents.push({
        id: Date.now(),
        title,
        date,
        time,
        description
    });

    selectedCalendarDate = date;

    const parts = date.split("-").map(Number);
    calendarMonth = new Date(parts[0], parts[1] - 1, 1);

    saveCalendarEvents();
    renderCalendar();
}

function editCalendarEvent(id) {
    const event = calendarEvents.find(item => item.id === id);

    if (!event) return;

    const newTitle = prompt("Edit event title:", event.title);

    if (newTitle === null) return;

    if (!newTitle.trim()) {
        alert("Event title cannot be empty.");
        return;
    }

    const newDate = prompt(
        "Edit date (YYYY-MM-DD):",
        event.date
    );

    if (newDate === null) return;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
        alert("Please enter a valid date.");
        return;
    }

    const parts = newDate.split("-").map(Number);
    const checkDate = new Date(parts[0], parts[1] - 1, parts[2]);

    if (
        checkDate.getFullYear() !== parts[0] ||
        checkDate.getMonth() !== parts[1] - 1 ||
        checkDate.getDate() !== parts[2]
    ) {
        alert("That date does not exist.");
        return;
    }

    event.title = newTitle.trim();
    event.date = newDate;

    selectedCalendarDate = newDate;
    calendarMonth = new Date(parts[0], parts[1] - 1, 1);

    saveCalendarEvents();
    renderCalendar();
}

function deleteCalendarEvent(id) {
    if (!confirm("Are you sure you want to delete this event?")) {
        return;
    }

    calendarEvents = calendarEvents.filter(
        event => event.id !== id
    );

    saveCalendarEvents();
    renderCalendar();
}



let tasks = JSON.parse(localStorage.getItem("schoolTasks")) || [];

let currentFilter = "all";

function showTodoList() {

    const content = document.getElementById("main-content");

    content.innerHTML = `
        
<div class="todo-input">

    <div class="todo-input-fields">

        <input
            type="text"
            id="taskInput"
            placeholder="Enter your task..."
        >

        <input
            type="date"
            id="taskDeadline"
        >

    </div>

    <div class="todo-input-actions">

        <button id="addTaskBtn">
            Add Task
        </button>

        <button
            type="button"
            class="todo-study-shortcut"
            onclick="showPage('study-tools')"
            title="Open Flashcards & Quiz Generator"
            aria-label="Open Flashcards & Quiz Generator"
        >
            📚
        </button>

    </div>

</div>


            <div class="todo-summary">

                <div>
                    <h3 id="totalTasks">0</h3>
                    <p>Total Tasks</p>
                </div>

                <div>
                    <h3 id="completedTasks">0</h3>
                    <p>Completed</p>
                </div>

                <div>
                    <h3 id="pendingTasks">0</h3>
                    <p>Pending</p>
                </div>

            </div>

            <div class="todo-filters">

    <button class="active" data-filter="all">
        All
    </button>

    <button data-filter="active">
        Active
    </button>

    <button data-filter="overdue">
        Overdue
    </button>

    <button data-filter="completed">
        Completed
    </button>

</div>

            <ul id="taskList"></ul>

            <p id="emptyMessage">
                No tasks yet. Add your first task!
            </p>

        </div>
    `;

    document.getElementById("addTaskBtn")
        .addEventListener("click", addTask);

    document.getElementById("taskInput")
        .addEventListener("keypress", function(event) {
            if (event.key === "Enter") {
                addTask();
            }
        });

    document.querySelectorAll(".todo-filters button")
        .forEach(button => {

            button.addEventListener("click", function() {

                document.querySelector(
                    ".todo-filters button.active"
                )?.classList.remove("active");

                this.classList.add("active");

                currentFilter = this.dataset.filter;

                displayTasks();
            });

        });

    displayTasks();
}


function saveTasks() {

    localStorage.setItem(
        "schoolTasks",
        JSON.stringify(tasks)
    );

}


function addTask() {

    const input = document.getElementById("taskInput");
    const deadlineInput = document.getElementById("taskDeadline");

    const taskName = input.value.trim();
    const deadline = deadlineInput.value;

    if (taskName === "") {
        alert("Please enter a task!");
        return;
    }

    tasks.push({

        id: Date.now(),

        name: taskName,

        deadline: deadline,

        completed: false

    });

    saveTasks();

    input.value = "";
    deadlineInput.value = "";

    displayTasks();

}


function displayTasks() {

    const taskList = document.getElementById("taskList");
    const emptyMessage = document.getElementById("emptyMessage");

    if (!taskList || !emptyMessage) return;

    taskList.innerHTML = "";

    const today = new Date();

    const todayString =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");

    const getTaskStatus = (task) => {

        if (task.completed) {
            return "completed";
        }

        if (task.deadline && task.deadline < todayString) {
            return "overdue";
        }

        return "active";
    };

    let filteredTasks = tasks.filter(task => {

        const status = getTaskStatus(task);

        if (currentFilter === "all") {
            return !task.completed;
        }

        return status === currentFilter;

    });

    emptyMessage.textContent = tasks.length === 0
        ? "No tasks yet. Add your first task!"
        : "No tasks in this category.";

    emptyMessage.style.display =
        filteredTasks.length === 0 ? "block" : "none";

    filteredTasks.forEach(task => {

        const status = getTaskStatus(task);

        const li = document.createElement("li");
        li.className = "todo-item";
        li.dataset.status = status;

        const info = document.createElement("div");
        info.className = "todo-info";

        const title = document.createElement("h3");
        title.textContent = task.name;

        const deadline = document.createElement("p");

        deadline.textContent = task.deadline
            ? "Deadline: " + task.deadline
            : "No deadline";

        if (status === "overdue") {
            deadline.textContent += " • Overdue";
            deadline.classList.add("overdue-text");
        }

        info.appendChild(title);
        info.appendChild(deadline);

        const actions = document.createElement("div");
        actions.className = "todo-actions";

        const completeBtn = document.createElement("button");

        completeBtn.textContent = "✓";
        completeBtn.className = "complete-btn";
        completeBtn.title = "Mark as completed";
        completeBtn.setAttribute("aria-label", completeBtn.title);

        completeBtn.onclick = function() {
            toggleTask(task.id);
        };

        const deleteBtn = document.createElement("button");

        deleteBtn.textContent = "×";
        deleteBtn.className = "delete-btn";
        deleteBtn.title = "Delete task";
        deleteBtn.setAttribute("aria-label", "Delete task");

        deleteBtn.onclick = function() {
            deleteTask(task.id);
        };

        actions.append(completeBtn, deleteBtn);

        li.append(info, actions);

        taskList.appendChild(li);

    });

    updateTaskSummary();

}

function toggleTask(id) {

    tasks = tasks.map(task => {

        if (task.id === id) {
            task.completed = !task.completed;
        }

        return task;

    });

    saveTasks();

    displayTasks();

}


function editTask(id) {

    const task = tasks.find(task => task.id === id);

    const newName = prompt(
        "Edit task:",
        task.name
    );

    if (newName === null || newName.trim() === "") {
        return;
    }

    const newDeadline = prompt(
        "Enter new deadline (YYYY-MM-DD):",
        task.deadline
    );

    if (newDeadline === null) {
        return;
    }

    task.name = newName.trim();
    task.deadline = newDeadline.trim();

    saveTasks();

    displayTasks();

}


function deleteTask(id) {

    if (confirm("Are you sure you want to delete this task?")) {

        tasks = tasks.filter(
            task => task.id !== id
        );

        saveTasks();

        displayTasks();

    }

}


function updateTaskSummary() {

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const pending = tasks.length - completed;

    document.getElementById("totalTasks").textContent =
        tasks.length;

    document.getElementById("completedTasks").textContent =
        completed;

    document.getElementById("pendingTasks").textContent =
        pending;

}


function checkClassCode() {

    const codeInput = document.getElementById("class-code");
    const message = document.getElementById("class-message");

    const code = codeInput.value.trim();

    if (code === "ABC123") {

        message.innerHTML = `
            <h3>Class found!</h3>

            <label for="name">Name:</label>

            <input 
                type="text" 
                id="name" 
                placeholder="Enter your name"
            >

            <button id="finish-button">Join Class</button>
        `;

        document
            .getElementById("finish-button")
            .addEventListener("click", joinClass);

    } 
    else {

        message.innerHTML = `
            <p>❌ Invalid class code.</p>
        `;

    }
}


function joinClass() {

    const name = document.getElementById("name").value;
    const message = document.getElementById("class-message");

    if (name === "") {

        message.innerHTML = `
            <p>⚠️ Please enter your name.</p>
        `;

        return;
    }

    message.innerHTML = `
        <h3>✅ Successfully joined!</h3>
        <p>Welcome, ${name}!</p>
    `;
}



const SUPABASE_URL = "https://ucgfplbnhnjkpdowjagf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_J9qFoCii3HEl25i-1BJN3Q_sEKZC-qe";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);


let selectedRole = "";

function selectRole(role) {
    selectedRole = role;

    document.getElementById("role-screen").hidden = true;
    document.getElementById("login-screen").hidden = false;

    document.getElementById("login-title").textContent =
        role === "teacher" ? "Teacher Login" : "Student Login";

    document.getElementById("login-message").textContent = "";
}

function backToRoles() {
    document.getElementById("login-screen").hidden = true;
    document.getElementById("role-screen").hidden = false;

    document.getElementById("login-message").textContent = "";
    document.getElementById("login-form").reset();

    selectedRole = "";
}

document.getElementById("login-form").addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("login-message");

    message.textContent = "Checking your account...";

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        message.textContent = "Login failed. Please check your email and password.";
        return;
    }

    const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("full_name, role")
        .eq("id", data.user.id)
        .single();

    if (profileError || !profile) {
        await supabaseClient.auth.signOut();
        message.textContent = "Your school profile could not be found. Please contact your administrator.";
        return;
    }

    if (profile.role !== selectedRole) {
        await supabaseClient.auth.signOut();
        message.textContent = "This account does not belong to the selected portal.";
        return;
    }

    document.getElementById("role-screen").hidden = true;
    document.getElementById("login-screen").hidden = true;
    document.getElementById("portal").hidden = false;

showPage("dashboard");

document.getElementById("main-content").insertAdjacentHTML(
    "afterbegin",
    `<p id="welcome-message">Welcome, ${escapeText(profile.full_name)}!</p>`
);
});

function escapeText(value) {
    const element = document.createElement("span");
    element.textContent = value || "Member";
    return element.innerHTML;
}

document.getElementById("logout-button").addEventListener("click", async function() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Could not log out. Please try again.");
        return;
    }

    document.getElementById("portal").hidden = true;
    document.getElementById("role-screen").hidden = false;
    document.getElementById("login-screen").hidden = true;

    document.getElementById("login-form").reset();
    document.getElementById("login-message").textContent = "";
    document.getElementById("welcome-message")?.remove();

    selectedRole = "";
});




let studySets = [];

try {
    studySets = JSON.parse(
        localStorage.getItem("schoolStudySets") || "[]"
    );
} catch (error) {
    studySets = [];
}

let studyHistory = [];

try {
    studyHistory = JSON.parse(
        localStorage.getItem("schoolStudyHistory") || "[]"
    );
} catch (error) {
    studyHistory = [];
}

let studyActiveSetId = null;
let studyCurrentCardIndex = 0;
let studyShowingAnswer = false;
let studyQuizQuestions = [];
let studyQuizAnswers = {};
let studyCurrentQuizSet = null;

function saveStudySets() {
    try {
        localStorage.setItem(
            "schoolStudySets",
            JSON.stringify(studySets)
        );
        return true;
    } catch (error) {
        alert(
            "Your study set could not be saved. " +
            "The browser may be running out of storage space. " +
            "Try removing large image attachments."
        );
        return false;
    }
}

function saveStudyHistory() {
    try {
        localStorage.setItem(
            "schoolStudyHistory",
            JSON.stringify(studyHistory)
        );
    } catch (error) {
        console.error("Could not save study history:", error);
    }
}

function createStudyId() {
    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return "study-" + Date.now() + "-" +
        Math.random().toString(36).slice(2);
}

function getActiveStudySet() {
    return studySets.find(
        set => set.id === studyActiveSetId
    );
}


function showStudyTools(view = "sets") {

    const content = document.getElementById("main-content");

    if (!content) return;

    content.innerHTML = `
        <div class="study-container">

            <div class="study-header">
                <div>
                    <h2>Flashcards & Quiz Generator</h2>
                    <p>
                        Create study materials, review lessons,
                        and test your knowledge.
                    </p>
                </div>

                <div class="study-set-actions">

    <button
        class="study-secondary-btn"
        onclick="showAIStudyGenerator()"
    >
        ✨ AI Generator
    </button>

    <button
        class="study-primary-btn"
        onclick="createStudySet()"
    >
        + Create Study Set
    </button>

    <button
        class="study-secondary-btn"
        onclick="loadStudySetsFromCloud()"
    >
        Load from Cloud
    </button>

</div>
            </div>

            <div class="study-tabs">

                <button
                    class="study-tab ${view === "sets" ? "active" : ""}"
                    onclick="showStudyTools('sets')"
                >
                    My Study Sets
                </button>

                <button
                    class="study-tab ${view === "history" ? "active" : ""}"
                    onclick="showStudyTools('history')"
                >
                    Study History
                </button>

            </div>

            <div id="study-content"></div>

        </div>
    `;

    if (view === "sets") {
        renderStudySets();
    } else if (view === "history") {
        renderStudyHistory();
    }
}


function renderStudySets() {

    const container = document.getElementById("study-content");

    if (!container) return;

    const totalCards = studySets.reduce(
        (total, set) => total + (set.cards || []).length,
        0
    );

    container.innerHTML = `

        <div class="study-stats">

            <div class="study-stat-card">
                <span>Total Study Sets</span>
                <strong>${studySets.length}</strong>
            </div>

            <div class="study-stat-card">
                <span>Total Flashcards</span>
                <strong>${totalCards}</strong>
            </div>

            <div class="study-stat-card">
                <span>Completed Quizzes</span>
                <strong>${studyHistory.length}</strong>
            </div>

        </div>

        <div class="study-toolbar">

            <h3>My Study Sets</h3>

            <input
                type="search"
                class="study-search"
                id="study-search"
                placeholder="Search study sets..."
            >

        </div>

        <div id="study-set-list"></div>

    `;

    document
        .getElementById("study-search")
        .addEventListener("input", renderStudySetCards);

    renderStudySetCards();
}

function renderStudySetCards() {

    const container = document.getElementById("study-set-list");

    if (!container) return;

    const search = (
        document.getElementById("study-search")?.value || ""
    ).toLowerCase();

    const filteredSets = studySets.filter(set => {

        const title = (set.title || "").toLowerCase();
        const subject = (set.subject || "").toLowerCase();

        return title.includes(search) ||
            subject.includes(search);

    });

    if (filteredSets.length === 0) {

        container.innerHTML = `
            <div class="study-empty">
                <h3>No study sets found</h3>
                <p>
                    Create your first study set to start learning.
                </p>

                <button
                    class="study-primary-btn"
                    onclick="createStudySet()"
                >
                    Create Study Set
                </button>
            </div>
        `;

        return;
    }

    container.innerHTML = `
        <div class="study-set-grid">

            ${filteredSets.map(set => `

                <div class="study-set-card">

                    <span class="study-tag">
                        ${escapeText(set.subject || "General")}
                    </span>

                    <h3>${escapeText(set.title)}</h3>

                    <p>
                        ${escapeText(
                            set.description || "No description added."
                        )}
                    </p>

                    <div class="study-set-meta">
                        <span>
                            ${(set.cards || []).length} flashcards
                        </span>

                        <span>
                            ${escapeText(set.difficulty || "Mixed")}
                        </span>
                    </div>

                    <div class="study-set-actions">

                        <button
                            class="study-primary-btn"
                            onclick="openStudySet('${set.id}')"
                        >
                            Open
                        </button>

                        <button
                            class="study-secondary-btn"
                            onclick="saveStudySetToCloud('${set.id}')"
                        >
                            Save to Cloud
                        </button>

                        <button
                            class="study-secondary-btn"
                            onclick="reviewStudySet('${set.id}')"
                        >
                            Review
                        </button>

                        <button
                            class="study-secondary-btn"
                            onclick="startStudyQuiz('${set.id}')"
                        >
                            Quiz
                        </button>

                        <button
                            class="study-secondary-btn"
                            onclick="duplicateStudySet('${set.id}')"
                        >
                            Copy
                        </button>

                        <button
                            class="study-danger-btn"
                            onclick="deleteStudySet('${set.id}')"
                        >
                            Delete
                        </button>

                    </div>

                </div>

            `).join("")}

        </div>
    `;
}


function createStudySet() {

    const content = document.getElementById("main-content");

    content.innerHTML = `

        <div class="study-container">

            <div class="study-header">
                <div>
                    <h2>Create Study Set</h2>
                    <p>Set up a new collection of study materials.</p>
                </div>

                <button
                    class="study-secondary-btn"
                    onclick="showStudyTools()"
                >
                    ← Back
                </button>
            </div>

            <div class="study-panel">

                <form id="study-set-form" class="study-form">

                    <div class="study-form-group">
                        <label for="study-title">
                            Study Set Title *
                        </label>

                        <input
                            type="text"
                            id="study-title"
                            placeholder="Example: General Biology"
                            maxlength="100"
                            required
                        >
                    </div>

                    <div class="study-form-grid">

                        <div class="study-form-group">
                            <label for="study-subject">
                                Subject
                            </label>

                            <input
                                type="text"
                                id="study-subject"
                                placeholder="Example: Science"
                            >
                        </div>

                        <div class="study-form-group">
                            <label for="study-difficulty">
                                Difficulty
                            </label>

                            <select id="study-difficulty">
                                <option>Mixed</option>
                                <option>Easy</option>
                                <option>Medium</option>
                                <option>Hard</option>
                            </select>
                        </div>

                    </div>

                    <div class="study-form-group">
                        <label for="study-description">
                            Description
                        </label>

                        <textarea
                            id="study-description"
                            placeholder="What will you learn in this study set?"
                        ></textarea>
                    </div>

                    <button
                        type="submit"
                        class="study-primary-btn"
                    >
                        Create Study Set
                    </button>

                </form>

            </div>

        </div>

    `;

    document
        .getElementById("study-set-form")
        .addEventListener("submit", function(event) {

            event.preventDefault();

            const newSet = {

                id: createStudyId(),

                title: document
                    .getElementById("study-title")
                    .value.trim(),

                subject: document
                    .getElementById("study-subject")
                    .value.trim(),

                difficulty: document
                    .getElementById("study-difficulty")
                    .value,

                description: document
                    .getElementById("study-description")
                    .value.trim(),

                cards: [],

                createdAt: new Date().toISOString(),

                updatedAt: new Date().toISOString()

            };

            studySets.push(newSet);

            if (!saveStudySets()) {
                studySets.pop();
                return;
            }

            studyActiveSetId = newSet.id;

            openStudySet(newSet.id);

        });

}


function openStudySet(id) {

    const set = studySets.find(item => item.id === id);

    if (!set) return;

    studyActiveSetId = id;

    const content = document.getElementById("main-content");

    content.innerHTML = `

        <div class="study-container">

            <div class="study-header">

                <div>
                    <h2>${escapeText(set.title)}</h2>

                    <p>
                        ${escapeText(set.subject || "General")}
                        · ${(set.cards || []).length} flashcards
                    </p>
                </div>

                <button
                    class="study-secondary-btn"
                    onclick="showStudyTools()"
                >
                    ← Back to Study Sets
                </button>

            </div>

            <div class="study-panel">

                <div class="study-toolbar">

                    <div>
                        <h3>Flashcards</h3>
                        <p>
                            Manage the questions and answers
                            in this study set.
                        </p>
                    </div>

                    <button
                        class="study-primary-btn"
                        onclick="createFlashcard()"
                    >
                        + Add Flashcard
                    </button>

                </div>

                <div class="study-set-actions">

                    <button
                        class="study-secondary-btn"
                        onclick="editStudySet('${set.id}')"
                    >
                        Edit Study Set Details
                    </button>

                    <button
                        class="study-secondary-btn"
                        onclick="reviewStudySet('${set.id}')"
                    >
                        Review Flashcards
                    </button>

                    <button
                        class="study-secondary-btn"
                        onclick="startStudyQuiz('${set.id}')"
                    >
                        Generate Quiz
                    </button>

                </div>

            </div>

            <div id="study-flashcard-list"></div>

        </div>

    `;

    renderFlashcardList();
}

function renderFlashcardList() {

    const set = getActiveStudySet();

    const container = document.getElementById(
        "study-flashcard-list"
    );

    if (!set || !container) return;

    if (!set.cards || set.cards.length === 0) {

        container.innerHTML = `
            <div class="study-empty">
                <h3>No flashcards yet</h3>
                <p>Add your first question and answer.</p>

                <button
                    class="study-primary-btn"
                    onclick="createFlashcard()"
                >
                    Add Flashcard
                </button>
            </div>
        `;

        return;
    }

    container.innerHTML = set.cards.map((card, index) => `

        <div class="study-panel">

            <div class="study-toolbar">

                <span class="study-tag">
                    Card ${index + 1}
                </span>

                <div class="study-set-actions">

                    <button
                        class="study-secondary-btn"
                        onclick="editFlashcard('${card.id}')"
                    >
                        Edit
                    </button>

                    <button
                        class="study-danger-btn"
                        onclick="deleteFlashcard('${card.id}')"
                    >
                        Delete
                    </button>

                </div>

            </div>

            <h3>${escapeText(card.question)}</h3>

            <p>
                ${escapeText(card.description || "")}
            </p>

            <p>
                <strong>Answer:</strong>
                ${escapeText(card.answer)}
            </p>

            ${
                card.choices && card.choices.length
                ? `<p>
                    <strong>Choices:</strong>
                    ${card.choices.map(choice =>
                        escapeText(choice)
                    ).join(" · ")}
                </p>`
                : ""
            }

            ${
                card.image
                ? `<img
                    src="${card.image}"
                    alt="Flashcard attachment"
                    style="max-width:180px;max-height:140px;object-fit:contain;"
                >`
                : ""
            }

            ${
                card.attachmentName
                ? `<p>
                    <small>
                        Attachment: ${escapeText(card.attachmentName)}
                    </small>
                </p>`
                : ""
            }

        </div>

    `).join("");

}


function editStudySet(id) {

    const set = studySets.find(item => item.id === id);

    if (!set) return;

    const content = document.getElementById("main-content");

    content.innerHTML = `

        <div class="study-container">

            <div class="study-header">
                <h2>Edit Study Set</h2>

                <button
                    class="study-secondary-btn"
                    onclick="openStudySet('${id}')"
                >
                    Cancel
                </button>
            </div>

            <div class="study-panel">

                <form id="edit-study-form" class="study-form">

                    <div class="study-form-group">
                        <label>Title</label>

                        <input
                            id="edit-study-title"
                            value="${escapeText(set.title)}"
                            required
                        >
                    </div>

                    <div class="study-form-group">
                        <label>Subject</label>

                        <input
                            id="edit-study-subject"
                            value="${escapeText(set.subject || "")}"
                        >
                    </div>

                    <div class="study-form-group">
                        <label>Difficulty</label>

                        <select id="edit-study-difficulty">

                            ${["Mixed", "Easy", "Medium", "Hard"]
                                .map(value => `
                                    <option
                                        ${set.difficulty === value ? "selected" : ""}
                                    >
                                        ${value}
                                    </option>
                                `).join("")}

                        </select>
                    </div>

                    <div class="study-form-group">
                        <label>Description</label>

                        <textarea id="edit-study-description">${escapeText(set.description || "")}</textarea>
                    </div>

                    <button
                        class="study-primary-btn"
                        type="submit"
                    >
                        Save Changes
                    </button>

                </form>

            </div>

        </div>

    `;

    document
        .getElementById("edit-study-form")
        .addEventListener("submit", function(event) {

            event.preventDefault();

            set.title = document
                .getElementById("edit-study-title")
                .value.trim();

            set.subject = document
                .getElementById("edit-study-subject")
                .value.trim();

            set.difficulty = document
                .getElementById("edit-study-difficulty")
                .value;

            set.description = document
                .getElementById("edit-study-description")
                .value.trim();

            set.updatedAt = new Date().toISOString();

            if (saveStudySets()) {
                openStudySet(id);
            }

        });

}


function createFlashcard() {
    renderFlashcardEditor();
}

function editFlashcard(cardId) {

    const set = getActiveStudySet();

    if (!set) return;

    const card = set.cards.find(
        item => item.id === cardId
    );

    if (!card) return;

    renderFlashcardEditor(card);
}

function renderFlashcardEditor(existingCard = null) {

    const set = getActiveStudySet();

    if (!set) return;

    const isEditing = Boolean(existingCard);

    const content = document.getElementById("main-content");

    content.innerHTML = `

        <div class="study-container">

            <div class="study-header">

                <div>
                    <h2>
                        ${isEditing ? "Edit Flashcard" : "Create Flashcard"}
                    </h2>

                    <p>
                        Study Set: ${escapeText(set.title)}
                    </p>
                </div>

                <button
                    class="study-secondary-btn"
                    onclick="openStudySet('${set.id}')"
                >
                    ← Back
                </button>

            </div>

            <div class="study-panel">

                <form
    id="flashcard-form"
    class="study-form"
    autocomplete="off"
>

                    <div class="study-form-group">

                        <label for="card-question">
                            Question / Term *
                        </label>

                        <input
                            id="card-question"
                            maxlength="500"
                            placeholder="Example: What is photosynthesis?"
                            value="${escapeText(existingCard?.question || "")}"
                            required
                        >

                    </div>

                    <div class="study-form-group">

                        <label for="card-description">
                            Description
                        </label>

                        <textarea
                            id="card-description"
                            placeholder="Example: The process by which plants make food using sunlight, water, and carbon dioxide."
                        >${escapeText(existingCard?.description || "")}</textarea>

                    </div>

                    <div class="study-form-group">

                        <label for="card-answer">
                            Correct Answer / Answer Key *
                        </label>

                        <textarea
                            id="card-answer"
                            placeholder="Example: Photosynthesis is the process plants use to convert light energy into chemical energy."
                            required
                        >${escapeText(existingCard?.answer || "")}</textarea>

                    </div>

                    <div class="study-form-group">

                        <label for="card-choices">
                            Multiple Choice Options
                        </label>

                        <textarea
                            id="card-choices"
                            placeholder="Example:&#10;A. Photosynthesis&#10;B. Respiration&#10;C. Transpiration&#10;D. Fermentation"
                        >${escapeText(
                            (existingCard?.choices || []).join("\n")
                        )}</textarea>

                        <small>
                            Leave blank if this is not a multiple-choice card.
                            The correct answer must match one of your choices
                            if you want to use it in a quiz.
                        </small>

                    </div>

                    <div class="study-form-group">

                        <label for="card-explanation">
                            Answer Explanation
                        </label>

                        <textarea
                            id="card-explanation"
                            placeholder="Example: Plants use chlorophyll to absorb sunlight, which provides energy for photosynthesis."
                        >${escapeText(existingCard?.explanation || "")}</textarea>

                    </div>

                    <div class="study-form-group">

                        <label for="card-image">
                            Attach an Image
                        </label>

                        <input
                            type="file"
                            id="card-image"
                            accept="image/*"
                        >

                        <div id="card-image-preview"
                             class="study-attachment-preview">

                            ${
                                existingCard?.image
                                ? `<img src="${existingCard.image}" alt="Current attachment">`
                                : ""
                            }

                        </div>

                    </div>

                    <div class="study-form-group">

                        <label for="card-file">
                            Attach a Document
                        </label>

                        <input
                            type="file"
                            id="card-file"
                            accept=".txt,.pdf,.doc,.docx"
                        >

                        <small>
                            Text files can be read by this version.
                            PDF and Word files can be attached as references,
                            but their contents are not extracted yet.
                        </small>

                        <p id="card-file-name">
                            ${escapeText(existingCard?.attachmentName || "")}
                        </p>

                    </div>

                    <button
                        class="study-primary-btn"
                        type="submit"
                    >
                        ${isEditing ? "Save Flashcard" : "Add Flashcard"}
                    </button>

                </form>

            </div>

        </div>

    `;
    if (!isEditing) {

        document.getElementById("card-question").value = "";
        document.getElementById("card-description").value = "";
        document.getElementById("card-answer").value = "";
        document.getElementById("card-choices").value = "";
        document.getElementById("card-explanation").value = "";

    }
    
    const imageInput = document.getElementById("card-image");

    imageInput.addEventListener("change", function() {

        const file = this.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select an image file.");
            this.value = "";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            alert("Please select an image smaller than 2 MB.");
            this.value = "";
            return;
        }

        const reader = new FileReader();

        reader.onload = function(event) {

            document.getElementById(
                "card-image-preview"
            ).innerHTML = `
                <img
                    src="${event.target.result}"
                    alt="Selected image"
                >
            `;

        };

        reader.readAsDataURL(file);

    });

    const fileInput = document.getElementById("card-file");

    fileInput.addEventListener("change", function() {

        const file = this.files[0];

        document.getElementById(
            "card-file-name"
        ).textContent = file ? file.name : "";

    });

    document
        .getElementById("flashcard-form")
        .addEventListener("submit", async function(event) {

            event.preventDefault();

            const question = document
                .getElementById("card-question")
                .value.trim();

            const description = document
                .getElementById("card-description")
                .value.trim();

            const answer = document
                .getElementById("card-answer")
                .value.trim();

            const choices = document
                .getElementById("card-choices")
                .value
                .split("\n")
                .map(value => value.trim())
                .filter(Boolean);

            const explanation = document
                .getElementById("card-explanation")
                .value.trim();

            if (!question || !answer) {
                alert("Please enter a question and correct answer.");
                return;
            }

            let image = existingCard?.image || null;

            const selectedImage = imageInput.files[0];

            if (selectedImage) {

                image = await new Promise((resolve, reject) => {

                    const reader = new FileReader();

                    reader.onload = event =>
                        resolve(event.target.result);

                    reader.onerror = reject;

                    reader.readAsDataURL(selectedImage);

                });

            }

            const selectedFile = fileInput.files[0];

            let attachmentName =
                existingCard?.attachmentName || "";

            let attachmentText =
                existingCard?.attachmentText || "";

            if (selectedFile) {

                attachmentName = selectedFile.name;

                if (
                    selectedFile.type === "text/plain" ||
                    selectedFile.name.toLowerCase().endsWith(".txt")
                ) {

                    attachmentText = await selectedFile.text();

                } else {

                    attachmentText = "";

                }

            }

            const cardData = {

                id: existingCard?.id || createStudyId(),

                question,
                description,
                answer,
                choices,
                explanation,
                image,
                attachmentName,
                attachmentText,

                updatedAt: new Date().toISOString()

            };

            if (isEditing) {

                const index = set.cards.findIndex(
                    item => item.id === existingCard.id
                );

                if (index !== -1) {
                    set.cards[index] = cardData;
                }

            } else {

                set.cards.push(cardData);

            }

            set.updatedAt = new Date().toISOString();

            if (saveStudySets()) {
                openStudySet(set.id);
            }

        });

}


function deleteFlashcard(cardId) {

    const set = getActiveStudySet();

    if (!set) return;

    if (!confirm("Delete this flashcard?")) return;

    set.cards = set.cards.filter(
        card => card.id !== cardId
    );

    set.updatedAt = new Date().toISOString();

    if (saveStudySets()) {
        openStudySet(set.id);
    }

}

function deleteStudySet(id) {

    if (!confirm("Are you sure you want to delete this study set?")) {
        return;
    }

    studySets = studySets.filter(
        set => set.id !== id
    );

    if (saveStudySets()) {
        showStudyTools();
    }

}

function duplicateStudySet(id) {

    const original = studySets.find(
        set => set.id === id
    );

    if (!original) return;

    const copy = JSON.parse(JSON.stringify(original));

    copy.id = createStudyId();

    copy.title = original.title + " (Copy)";

    copy.cards = copy.cards.map(card => ({
        ...card,
        id: createStudyId()
    }));

    copy.createdAt = new Date().toISOString();

    copy.updatedAt = new Date().toISOString();

    studySets.push(copy);

    if (saveStudySets()) {
        renderStudySets();
    }

}


function reviewStudySet(id) {

    const set = studySets.find(
        item => item.id === id
    );

    if (!set || !set.cards.length) {
        alert("Add flashcards before starting review.");
        return;
    }

    studyActiveSetId = id;

    studyCurrentCardIndex = 0;

    studyShowingAnswer = false;

    renderReviewMode();

}

function renderReviewMode() {

    const set = getActiveStudySet();

    if (!set) return;

    const card = set.cards[studyCurrentCardIndex];

    const content = document.getElementById("main-content");

    content.innerHTML = `

        <div class="study-container">

            <div class="study-header">

                <div>
                    <h2>Flashcard Review</h2>
                    <p>${escapeText(set.title)}</p>
                </div>

                <button
                    class="study-secondary-btn"
                    onclick="openStudySet('${set.id}')"
                >
                    Exit Review
                </button>

            </div>

            <div class="study-review-container">

                <div class="study-review-progress">

                    Card ${studyCurrentCardIndex + 1}
                    of ${set.cards.length}

                </div>

                <div
                    class="study-flashcard"
                    onclick="flipStudyCard()"
                >

                    <span class="study-tag">
                        ${studyShowingAnswer ? "ANSWER" : "QUESTION"}
                    </span>

                    ${
                        studyShowingAnswer
                        ? `
                            <h3>${escapeText(card.answer)}</h3>

                            <p>
                                ${escapeText(card.explanation || "")}
                            </p>
                        `
                        : `
                            <h3>${escapeText(card.question)}</h3>

                            <p>
                                ${escapeText(card.description || "")}
                            </p>
                        `
                    }

                    ${
                        card.image
                        ? `<img src="${card.image}" alt="Flashcard image">`
                        : ""
                    }

                    <small>
                        Click the card to flip it.
                    </small>

                </div>

                <div class="study-review-controls">

                    <button
                        class="study-secondary-btn"
                        onclick="previousStudyCard()"
                        ${studyCurrentCardIndex === 0 ? "disabled" : ""}
                    >
                        Previous
                    </button>

                    <button
                        class="study-primary-btn"
                        onclick="flipStudyCard()"
                    >
                        Flip Card
                    </button>

                    <button
                        class="study-secondary-btn"
                        onclick="nextStudyCard()"
                    >
                        Next
                    </button>

                </div>

            </div>

        </div>

    `;

}

function flipStudyCard() {

    studyShowingAnswer = !studyShowingAnswer;

    renderReviewMode();

}

function nextStudyCard() {

    const set = getActiveStudySet();

    if (!set) return;

    if (studyCurrentCardIndex < set.cards.length - 1) {

        studyCurrentCardIndex++;

        studyShowingAnswer = false;

        renderReviewMode();

    } else {

        alert("You have reached the end of this study set!");

    }

}

function previousStudyCard() {

    if (studyCurrentCardIndex > 0) {

        studyCurrentCardIndex--;

        studyShowingAnswer = false;

        renderReviewMode();

    }

}


function startStudyQuiz(id) {

    const set = studySets.find(
        item => item.id === id
    );

    if (!set || !set.cards.length) {
        alert("Add flashcards before generating a quiz.");
        return;
    }

    studyActiveSetId = id;

    const content = document.getElementById("main-content");

    content.innerHTML = `

        <div class="study-container">

            <div class="study-header">

                <div>
                    <h2>Quiz Generator</h2>
                    <p>${escapeText(set.title)}</p>
                </div>

                <button
                    class="study-secondary-btn"
                    onclick="openStudySet('${set.id}')"
                >
                    ← Back
                </button>

            </div>

            <div class="study-panel">

                <h3>Customize Your Quiz</h3>

                <form id="study-quiz-settings" class="study-form">

                    <div class="study-form-group">

                        <label for="quiz-count">
                            Number of Questions
                        </label>

                        <select id="quiz-count">

                            <option value="5">5 Questions</option>
                            <option value="10">10 Questions</option>
                            <option value="15">15 Questions</option>
                            <option value="20">20 Questions</option>
                            <option value="all">All Available Questions</option>

                        </select>

                    </div>

                    <div class="study-form-group">

                        <label for="quiz-type">
                            Question Type
                        </label>

                        <select id="quiz-type">

                            <option value="all">
                                All Available Types
                            </option>

                            <option value="multiple">
                                Multiple Choice
                            </option>

                            <option value="identification">
                                Identification
                            </option>

                        </select>

                    </div>

                    <div class="study-form-group">

                        <label>
                            <input
                                type="checkbox"
                                id="quiz-shuffle"
                                checked
                                style="width:auto"
                            >

                            Shuffle Questions
                        </label>

                    </div>

                    <div class="study-form-group">

                        <label>
                            <input
                                type="checkbox"
                                id="quiz-explanations"
                                checked
                                style="width:auto"
                            >

                            Show Answer Explanations
                        </label>

                    </div>

                    <button
                        type="submit"
                        class="study-primary-btn"
                    >
                        Start Quiz
                    </button>

                </form>

            </div>

        </div>

    `;

    document
        .getElementById("study-quiz-settings")
        .addEventListener("submit", function(event) {

            event.preventDefault();

            generateStudyQuiz();

        });

}

function generateStudyQuiz() {

    const set = getActiveStudySet();

    if (!set) return;

    const type = document.getElementById("quiz-type").value;

    let questions = set.cards.filter(card => {

        if (type === "multiple") {
            return card.choices &&
                card.choices.length >= 2 &&
                card.choices.some(
                    choice => choice.trim().toLowerCase() ===
                        card.answer.trim().toLowerCase()
                );
        }

        return true;

    });

    if (type === "multiple" && questions.length === 0) {

        alert(
            "There are no cards with valid multiple-choice options. " +
            "Add choices that include the correct answer first."
        );

        return;

    }

    if (type === "identification") {
        questions = set.cards;
    }

    const countValue = document.getElementById("quiz-count").value;

    const count = countValue === "all"
        ? questions.length
        : Number(countValue);

    if (document.getElementById("quiz-shuffle").checked) {

        questions = [...questions].sort(
            () => Math.random() - 0.5
        );

    }

    studyQuizQuestions = questions.slice(0, count).map(card => {

        let choices = [...(card.choices || [])];

        const isMultiple = choices.length >= 2 &&
            choices.some(
                choice => choice.trim().toLowerCase() ===
                    card.answer.trim().toLowerCase()
            );

        return {

            ...card,

            type: type === "identification"
    ? "identification"
    : isMultiple
        ? "multiple"
        : "identification",

            quizChoices: isMultiple
                ? choices.sort(() => Math.random() - 0.5)
                : []

        };

    });

    studyQuizAnswers = {};

    studyCurrentQuizSet = {

        id: set.id,

        title: set.title,

        showExplanations: document
            .getElementById("quiz-explanations")
            .checked

    };

    if (!studyQuizQuestions.length) {
        alert("No available questions.");
        return;
    }

    renderStudyQuiz();

}


function renderStudyQuiz() {

    const content = document.getElementById("main-content");

    const set = getActiveStudySet();

    if (!content || !set) return;

    content.innerHTML = `

        <div class="study-container">

            <div class="study-header">

                <div>
                    <h2>Quiz: ${escapeText(set.title)}</h2>

                    <p>
                        ${studyQuizQuestions.length} questions
                    </p>
                </div>

                <button
                    class="study-secondary-btn"
                    onclick="openStudySet('${set.id}')"
                >
                    Exit Quiz
                </button>

            </div>

            <form id="study-quiz-form">

                <div class="study-quiz-container">

                    ${studyQuizQuestions.map((card, index) => `

                        <div class="study-quiz-question">

                            <span class="study-tag">
                                Question ${index + 1}
                            </span>

                            <h3>
                                ${escapeText(card.question)}
                            </h3>

                            ${
                                card.description
                                ? `<p>${escapeText(card.description)}</p>`
                                : ""
                            }

                            ${
                                card.type === "multiple"
                                ? `

                                    <div class="study-quiz-options">

                                        ${card.quizChoices.map((choice, choiceIndex) => `

                                            <label class="study-quiz-option">

                                                <input
                                                    type="radio"
                                                    name="question-${index}"
                                                    value="${escapeText(choice)}"
                                                >

                                                ${escapeText(choice)}

                                            </label>

                                        `).join("")}

                                    </div>

                                `
                                : `

                                    <div class="study-form-group">

                                        <input
                                            type="text"
                                            name="question-${index}"
                                            placeholder="Type your answer..."
                                            autocomplete="off"
                                        >

                                    </div>

                                `
                            }

                        </div>

                    `).join("")}

                    <button
                        type="submit"
                        class="study-primary-btn"
                    >
                        Submit Quiz
                    </button>

                </div>

            </form>

        </div>

    `;

    document
        .getElementById("study-quiz-form")
        .addEventListener("submit", function(event) {

            event.preventDefault();

            submitStudyQuiz();

        });

}


function submitStudyQuiz() {

    const form = document.getElementById("study-quiz-form");

    if (!form) return;

    const results = [];

    let score = 0;

    studyQuizQuestions.forEach((card, index) => {

        const selected = form.querySelector(
            `[name="question-${index}"]:checked`
        );

        const typed = form.querySelector(
            `[name="question-${index}"]:not([type="radio"])`
        );

        const userAnswer = selected
            ? selected.value
            : typed?.value.trim() || "";

        const correctAnswer = card.answer.trim();

        const isCorrect = userAnswer.toLowerCase() ===
            correctAnswer.toLowerCase();

        if (isCorrect) {
            score++;
        }

        results.push({

            question: card.question,

            userAnswer: userAnswer || "No answer",

            correctAnswer,

            isCorrect,

            explanation: card.explanation || ""

        });

    });

    const percentage = Math.round(
        (score / studyQuizQuestions.length) * 100
    );

    const historyEntry = {

        id: createStudyId(),

        setId: studyActiveSetId,

        title: studyQuizQuestions.length
            ? studyCurrentQuizSet.title
            : "Quiz",

        score,

        total: studyQuizQuestions.length,

        percentage,

        date: new Date().toISOString()

    };

    studyHistory.unshift(historyEntry);

    saveStudyHistory();

    renderStudyResults(score, results, percentage);

}


function renderStudyResults(score, results, percentage) {

    const content = document.getElementById("main-content");

    const set = getActiveStudySet();

    content.innerHTML = `

        <div class="study-container">

            <div class="study-header">
                <div>
                    <h2>Quiz Results</h2>
                    <p>${escapeText(set?.title || "Study Quiz")}</p>
                </div>
            </div>

            <div class="study-result">

                <h3>Quiz Completed!</h3>

                <div class="study-result-score">
                    ${percentage}%
                </div>

                <h3>
                    ${score} out of ${results.length} correct
                </h3>

                <p>
                    ${
                        percentage >= 90
                        ? "Excellent work! You have a strong understanding of this material."
                        : percentage >= 75
                        ? "Good job! Review the questions you missed."
                        : percentage >= 50
                        ? "Keep practicing. You are making progress."
                        : "Take some time to review the flashcards and try again."
                    }
                </p>

                <button
                    class="study-primary-btn"
                    onclick="startStudyQuiz('${studyActiveSetId}')"
                >
                    Try Again
                </button>

                <button
                    class="study-secondary-btn"
                    onclick="openStudySet('${studyActiveSetId}')"
                >
                    Back to Study Set
                </button>

            </div>

            <div class="study-panel">

                <h3>Answer Review</h3>

                ${results.map((item, index) => `

                    <div class="study-answer-review ${
                        item.isCorrect ? "correct" : "incorrect"
                    }">

                        <strong>
                            ${index + 1}. ${escapeText(item.question)}
                        </strong>

                        <p>
                            Your answer:
                            ${escapeText(item.userAnswer)}
                        </p>

                        <p>
                            Correct answer:
                            ${escapeText(item.correctAnswer)}
                        </p>

                        ${
                            studyCurrentQuizSet?.showExplanations &&
                            item.explanation
                            ? `<p>
                                Explanation:
                                ${escapeText(item.explanation)}
                            </p>`
                            : ""
                        }

                        <strong>
                            ${item.isCorrect ? "Correct" : "Incorrect"}
                        </strong>

                    </div>

                `).join("")}

            </div>

        </div>

    `;

}


function renderStudyHistory() {

    const container = document.getElementById("study-content");

    if (!container) return;

    if (studyHistory.length === 0) {

        container.innerHTML = `
            <div class="study-empty">

                <h3>No study history yet</h3>

                <p>
                    Your completed quizzes will appear here.
                </p>

            </div>
        `;

        return;
    }

    container.innerHTML = `

        <div class="study-panel">

            <div class="study-toolbar">

                <h3>Recent Quiz Results</h3>

                <button
                    class="study-danger-btn"
                    onclick="clearStudyHistory()"
                >
                    Clear History
                </button>

            </div>

            ${studyHistory.map(item => `

                <div class="study-history-item">

                    <div>

                        <strong>
                            ${escapeText(item.title)}
                        </strong>

                        <p>
                            ${new Date(item.date).toLocaleString()}
                        </p>

                    </div>

                    <div>

                        <strong>
                            ${item.percentage}%
                        </strong>

                        <p>
                            ${item.score} / ${item.total} correct
                        </p>

                    </div>

                </div>

            `).join("")}

        </div>

    `;

}

function clearStudyHistory() {

    if (!confirm("Clear all study history?")) return;

    studyHistory = [];

    saveStudyHistory();

    renderStudyHistory();

}


async function readStudyTextFile(file) {

    if (!file) return "";

    if (
        file.type === "text/plain" ||
        file.name.toLowerCase().endsWith(".txt")
    ) {

        return await file.text();

    }

    throw new Error(
        "This version can read TXT files. " +
        "PDF and DOCX extraction will be added separately."
    );

}


function showAIStudyGenerator() {

    const content = document.getElementById("main-content");

    content.innerHTML = `

        <div class="study-container">

            <div class="study-header">

                <div>
                    <h2>AI Flashcard Generator</h2>

                    <p>
                        Turn your notes into study questions
                        and answers.
                    </p>
                </div>

                <button
                    class="study-secondary-btn"
                    onclick="showStudyTools()"
                >
                    ← Back
                </button>

            </div>

            <div class="study-ai-box">

                <h3>Generate Study Materials</h3>

                <p>
                    Paste your notes or upload a TXT file.
                    The AI will create flashcards based on
                    the material you provide.
                </p>

            </div>

            <div class="study-panel">

                <form id="ai-study-form" class="study-form">

                    <div class="study-form-group">

                        <label>Study Set Title</label>

                        <input
                            id="ai-study-title"
                            placeholder="Example: Chemistry - Atoms"
                            required
                        >

                    </div>

                    <div class="study-form-group">

                        <label>Number of Flashcards</label>

                        <select id="ai-study-count">

                            <option value="5">5</option>
                            <option value="10" selected>10</option>
                            <option value="15">15</option>
                            <option value="20">20</option>
                            <option value="25">25</option>

                        </select>

                    </div>

                    <div class="study-form-group">

                        <label>Paste Your Notes</label>

                        <textarea
                            id="ai-study-notes"
                            rows="12"
                            placeholder="Paste your lesson notes here..."
                        ></textarea>

                    </div>

                    <div class="study-form-group">

                        <label>Or Upload a TXT File</label>

                        <input
                            type="file"
                            id="ai-study-file"
                            accept=".txt,text/plain"
                        >

                    </div>

                    <p id="ai-study-message"></p>

                    <button
                        type="submit"
                        class="study-primary-btn"
                    >
                        Generate Flashcards
                    </button>

                </form>

            </div>

        </div>

    `;

    document
        .getElementById("ai-study-form")
        .addEventListener("submit", generateAIStudySet);

}

async function generateAIStudySet(event) {

    event.preventDefault();

    const message = document.getElementById(
        "ai-study-message"
    );

    const title = document.getElementById(
        "ai-study-title"
    ).value.trim();

    const count = Number(
        document.getElementById("ai-study-count").value
    );

    let notes = document.getElementById(
        "ai-study-notes"
    ).value.trim();

    const file = document.getElementById(
        "ai-study-file"
    ).files[0];

    try {

        if (file) {

            const fileText = await readStudyTextFile(file);

            notes += "\n\n" + fileText;

        }

        if (notes.length < 40) {

            message.textContent =
                "Please provide more notes before generating.";

            return;

        }

        message.textContent = "Generating your flashcards...";

        const { data, error } = await supabaseClient.functions.invoke(
            "generate-study-set",
            {
                body: {
                    title,
                    notes,
                    count
                }
            }
        );

        if (error) throw error;

        if (!data || !Array.isArray(data.cards)) {
            throw new Error("The AI returned an invalid response.");
        }

        const newSet = {

            id: createStudyId(),

            title,

            subject: "AI Generated",

            description: "Generated from supplied study notes.",

            difficulty: "Mixed",

            cards: data.cards.map(card => ({

                id: createStudyId(),

                question: String(card.question || ""),

                description: String(card.description || ""),

                answer: String(card.answer || ""),

                choices: Array.isArray(card.choices)
                    ? card.choices.map(String)
                    : [],

                explanation: String(card.explanation || ""),

                image: null,

                attachmentName: "",

                attachmentText: ""

            })),

            createdAt: new Date().toISOString(),

            updatedAt: new Date().toISOString()

        };

        if (!newSet.cards.length) {
            throw new Error("No flashcards were generated.");
        }

        studySets.push(newSet);

        if (!saveStudySets()) {
            studySets.pop();
            throw new Error("Could not save the generated study set.");
        }

        studyActiveSetId = newSet.id;

        openStudySet(newSet.id);

    } catch (error) {

        console.error("AI generation error:", error);

        message.textContent =
            error.message ||
            "Something went wrong while generating flashcards.";

    }

}


async function saveStudySetToCloud(id) {

    const set = studySets.find(
        item => item.id === id
    );

    if (!set) {
        alert("Study set not found.");
        return;
    }

    const {
        data: { user },
        error: userError
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
        alert("Please log in before saving to the cloud.");
        return;
    }

    const { error } = await supabaseClient
        .from("study_sets")
        .upsert({

            id: set.id,

            user_id: user.id,

            title: set.title,

            subject: set.subject,

            description: set.description,

            difficulty: set.difficulty,

            cards: set.cards,

            updated_at: new Date().toISOString()

        }, {
            onConflict: "id"
        });

    if (error) {

        console.error(error);

        alert(
            "Could not save to Supabase. " +
            "Check that the study_sets table and policies are configured."
        );

        return;
    }

    alert("Study set saved to your cloud account.");

}


async function loadStudySetsFromCloud() {

    const {
        data: { user },
        error: userError
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
        alert("Please log in first.");
        return;
    }

    const { data, error } = await supabaseClient
        .from("study_sets")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });

    if (error) {

        console.error(error);

        alert("Could not load your cloud study sets.");

        return;
    }

    studySets = (data || []).map(row => ({

        id: row.id,

        title: row.title,

        subject: row.subject,

        description: row.description,

        difficulty: row.difficulty,

        cards: row.cards || [],

        createdAt: row.created_at,

        updatedAt: row.updated_at

    }));

    saveStudySets();

    showStudyTools();

}


