const ATTENDANCE_STATUS = ["Present", "Late", "Absent", "Excused"];

let classCache = [];
let openClass = null;
let classAccess = null;

function makeCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    return Array.from(bytes).map(function (b) {
        return chars[b % chars.length];
    }).join("");
}

async function renderClasses() {
    const content = document.getElementById("main-content");
    const teacher = currentRole === "teacher";
    openClass = null;

    content.innerHTML = `
        <h2>${teacher ? "Class Management" : "My Classes"}</h2>
        <p>${teacher
            ? "Create classes, share the class code, and manage tasks, attendance and class officers."
            : "Join a class with the code from your teacher, then open it to see tasks."}</p>
        ${teacher ? `
        <form id="class-create-form" class="grid-form">
            <input type="text" id="class-name" placeholder="Class name" required>
            <input type="text" id="class-subject" placeholder="Subject">
            <button type="submit">Create class</button>
        </form>
        ` : `
        <form id="class-join-form" class="grid-form">
            <input type="text" id="join-code" placeholder="Class code" maxlength="10" required>
            <button type="submit">Join class</button>
        </form>
        `}
        <p id="class-status" class="status"></p>
        <div id="class-grid"></div>
        <div id="class-detail"></div>
    `;

    if (teacher) {
        document.getElementById("class-create-form").addEventListener("submit", createClass);
    } else {
        document.getElementById("class-join-form").addEventListener("submit", joinWithCode);
    }

    loadClassList();
}

async function createClass(event) {
    event.preventDefault();

    for (let attempt = 0; attempt < 4; attempt++) {
        const { error } = await supabaseClient.from("classes").insert({
            name: field("class-name"),
            subject: field("class-subject"),
            code: makeCode(),
            owner_id: currentUserId
        });

        if (!error) {
            document.getElementById("class-create-form").reset();
            showStatus("class-status", "Class created.", false);
            loadClassList();
            return;
        }

        if (error.code !== "23505") {
            break;
        }
    }

    showStatus("class-status", "Could not create the class. Please try again.", true);
}

async function joinWithCode(event) {
    event.preventDefault();

    const { data, error } = await supabaseClient.rpc("join_class", { p_code: field("join-code") });

    if (error) {
        showStatus("class-status", error.message, true);
        return;
    }

    document.getElementById("class-join-form").reset();
    showStatus("class-status", "You joined " + data + ".", false);
    loadClassList();
}

async function loadClassList() {
    const grid = document.getElementById("class-grid");
    const teacher = currentRole === "teacher";

    const { data, error } = await supabaseClient
        .from("classes")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        grid.innerHTML = `<p class="empty">Could not load classes.</p>`;
        return;
    }

    classCache = data;

    if (data.length === 0) {
        grid.innerHTML = `<p class="empty">${teacher ? "No classes yet. Create your first one above." : "You have not joined any class yet."}</p>`;
        return;
    }

    grid.innerHTML = `<div class="room-grid">${data.map(function (item) {
        const isOwner = teacher && item.owner_id === currentUserId;
        return `
            <div class="room-card">
                <strong>${safe(item.name)}</strong>
                <span>${safe(item.subject)}</span>
                ${teacher ? `<span>Code: <b class="code">${safe(item.code)}</b></span>` : ""}
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
                    <button class="ghost" data-open-class="${item.id}">Open</button>
                    ${isOwner ? `<button class="ghost" data-delete-class="${item.id}" style="color:var(--alert)">Delete</button>` : ""}
                </div>
            </div>
        `;
    }).join("")}</div>`;
}

async function openClassDetail(id) {
    const item = classCache.find(function (c) { return c.id === id; });

    if (!item) {
        return;
    }

    openClass = item;
    const teacher = currentRole === "teacher";
    const access = {
        teacher: teacher,
        owner: teacher && item.owner_id === currentUserId,
        attendance: teacher,
        assign: teacher
    };

    if (!teacher) {
        const { data } = await supabaseClient
            .from("class_members")
            .select("is_officer, can_attendance, can_assignments")
            .eq("class_id", id)
            .eq("student_id", currentUserId)
            .single();

        if (data && data.is_officer) {
            access.attendance = data.can_attendance;
            access.assign = data.can_assignments;
        }
    }

    classAccess = access;

    const tabs = [["assignments", "Assignments"]];

    if (access.attendance) {
        tabs.push(["attendance", "Attendance"]);
    }
    if (access.teacher) {
        tabs.push(["officers", "Officers"]);
    }
    if (access.owner) {
        tabs.push(["teachers", "Co-teachers"]);
    }

    const detail = document.getElementById("class-detail");

    detail.innerHTML = `
        <h3 class="sub">${safe(item.name)}
            ${access.owner ? `<button class="ghost" data-new-code="${item.id}">New class code</button>` : ""}
        </h3>
        <div class="tabs">
            ${tabs.map(function (t) { return `<button class="tab" data-tab="${t[0]}">${t[1]}</button>`; }).join("")}
        </div>
        <div id="class-tab"></div>
    `;

    detail.scrollIntoView({ behavior: "smooth" });
    showTab("assignments");
}

function showTab(name) {
    document.querySelectorAll(".tabs .tab").forEach(function (button) {
        button.classList.toggle("active", button.dataset.tab === name);
    });

    if (name === "assignments") {
        tabAssignments();
    } else if (name === "attendance") {
        tabAttendance();
    } else if (name === "officers") {
        tabOfficers();
    } else if (name === "teachers") {
        tabTeachers();
    }
}

function tabAssignments() {
    const box = document.getElementById("class-tab");

    box.innerHTML = `
        ${classAccess.assign ? `
        <form id="assign-form" class="grid-form">
            <input type="text" id="as-title" placeholder="Title" required>
            <label>Due date <input type="date" id="as-due"></label>
            <textarea id="as-details" placeholder="Details"></textarea>
            <button type="submit">Post task</button>
        </form>
        <p id="assign-status" class="status"></p>
        ` : ""}
        <div id="assign-list"></div>
    `;

    if (classAccess.assign) {
        document.getElementById("assign-form").addEventListener("submit", addAssignment);
    }

    loadAssignments();
}

async function addAssignment(event) {
    event.preventDefault();

    const { error } = await supabaseClient.from("assignments").insert({
        class_id: openClass.id,
        title: field("as-title"),
        details: field("as-details"),
        due_date: field("as-due") || null,
        created_by: currentUserId
    });

    if (error) {
        showStatus("assign-status", "Could not post the task. Please try again.", true);
        return;
    }

    document.getElementById("assign-form").reset();
    showStatus("assign-status", "Task posted.", false);
    loadAssignments();
}

async function loadAssignments() {
    const list = document.getElementById("assign-list");

    const { data, error } = await supabaseClient
        .from("assignments")
        .select("*")
        .eq("class_id", openClass.id)
        .order("due_date", { ascending: true });

    if (error) {
        list.innerHTML = `<p class="empty">Could not load tasks.</p>`;
        return;
    }

    const rows = data.map(function (row) {
        const canRemove = classAccess.teacher || row.created_by === currentUserId;
        return `
            <tr>
                <td>${safe(row.title)}</td>
                <td>${safe(row.details)}</td>
                <td>${row.due_date || "No due date"}</td>
                ${canRemove ? `<td><button class="danger" data-cdel="assignments" data-id="${row.id}">Remove</button></td>` : "<td></td>"}
            </tr>
        `;
    });

    list.innerHTML = buildTable(["Task", "Details", "Due", ""], rows);
}

function tabAttendance() {
    const box = document.getElementById("class-tab");
    const today = new Date().toLocaleDateString("en-CA");

    box.innerHTML = `
        <p class="hint">Attendance records are visible only to teachers and officers allowed to take attendance.</p>
        <form id="att-form" class="grid-form">
            <label>Date <input type="date" id="att-date" value="${today}" required></label>
            <button type="submit">Save attendance</button>
        </form>
        <p id="att-status" class="status"></p>
        <div id="att-list"></div>
    `;

    document.getElementById("att-date").addEventListener("change", loadAttendance);
    document.getElementById("att-form").addEventListener("submit", saveAttendance);
    loadAttendance();
}

async function loadAttendance() {
    const list = document.getElementById("att-list");

    const { data: roster, error } = await supabaseClient.rpc("class_roster", { p_class: openClass.id });

    if (error) {
        list.innerHTML = `<p class="empty">Could not load the class list.</p>`;
        return;
    }

    const { data: records } = await supabaseClient
        .from("attendance")
        .select("student_id, status")
        .eq("class_id", openClass.id)
        .eq("att_date", field("att-date"));

    const saved = {};
    (records || []).forEach(function (r) {
        saved[r.student_id] = r.status;
    });

    const rows = roster.map(function (student) {
        const current = saved[student.student_id] || "Present";
        return `
            <tr>
                <td>${safe(student.full_name)}</td>
                <td>${safe(student.section)}</td>
                <td>
                    <select data-student="${student.student_id}">
                        ${ATTENDANCE_STATUS.map(function (s) {
                            return `<option${s === current ? " selected" : ""}>${s}</option>`;
                        }).join("")}
                    </select>
                </td>
            </tr>
        `;
    });

    list.innerHTML = buildTable(["Student", "Section", "Status"], rows);
}

async function saveAttendance(event) {
    event.preventDefault();

    const date = field("att-date");
    const selects = document.querySelectorAll("#att-list select[data-student]");

    if (selects.length === 0) {
        showStatus("att-status", "No students have joined this class yet.", true);
        return;
    }

    const records = Array.from(selects).map(function (select) {
        return {
            class_id: openClass.id,
            student_id: select.dataset.student,
            att_date: date,
            status: select.value,
            marked_by: currentUserId
        };
    });

    const { error } = await supabaseClient
        .from("attendance")
        .upsert(records, { onConflict: "class_id,student_id,att_date" });

    if (error) {
        showStatus("att-status", "Could not save attendance. Please try again.", true);
        return;
    }

    showStatus("att-status", "Attendance saved for " + date + ".", false);
}

function tabOfficers() {
    const box = document.getElementById("class-tab");

    box.innerHTML = `
        <p class="hint">Tick Officer, set a title, then choose what that officer may do. Permissions apply only to officers.</p>
        <p id="officer-status" class="status"></p>
        <div id="officer-list"></div>
    `;

    loadOfficers();
}

async function loadOfficers() {
    const list = document.getElementById("officer-list");

    const { data, error } = await supabaseClient.rpc("class_roster", { p_class: openClass.id });

    if (error) {
        list.innerHTML = `<p class="empty">Could not load the class list.</p>`;
        return;
    }

    const rows = data.map(function (student) {
        return `
            <tr>
                <td>${safe(student.full_name)}</td>
                <td><input type="checkbox" data-f="is_officer"${student.is_officer ? " checked" : ""}></td>
                <td><input type="text" data-f="officer_title" value="${safe(student.officer_title)}" placeholder="e.g. President"></td>
                <td><input type="checkbox" data-f="can_attendance"${student.can_attendance ? " checked" : ""}></td>
                <td><input type="checkbox" data-f="can_assignments"${student.can_assignments ? " checked" : ""}></td>
                <td><button class="ghost" data-save-officer="${student.student_id}">Save</button></td>
            </tr>
        `;
    });

    list.innerHTML = buildTable(["Student", "Officer", "Title", "Attendance", "Post tasks", ""], rows);
}

function tabTeachers() {
    const box = document.getElementById("class-tab");

    box.innerHTML = `
        <p class="hint">Co-teachers can see this class, post tasks and take attendance. Add them by their account email.</p>
        <form id="cot-form" class="grid-form">
            <input type="email" id="cot-email" placeholder="Teacher email" required>
            <button type="submit">Add teacher</button>
        </form>
        <p id="cot-status" class="status"></p>
        <div id="cot-list"></div>
    `;

    document.getElementById("cot-form").addEventListener("submit", addCoTeacher);
    loadCoTeachers();
}

async function addCoTeacher(event) {
    event.preventDefault();

    const { error } = await supabaseClient.rpc("add_co_teacher", {
        p_class: openClass.id,
        p_email: field("cot-email")
    });

    if (error) {
        showStatus("cot-status", error.message, true);
        return;
    }

    document.getElementById("cot-form").reset();
    showStatus("cot-status", "Teacher added.", false);
    loadCoTeachers();
}

async function loadCoTeachers() {
    const list = document.getElementById("cot-list");

    const { data, error } = await supabaseClient.rpc("class_teacher_list", { p_class: openClass.id });

    if (error) {
        list.innerHTML = `<p class="empty">Could not load teachers.</p>`;
        return;
    }

    const rows = data.map(function (row) {
        return `
            <tr>
                <td>${safe(row.full_name)}</td>
                <td>${row.is_owner ? "Owner" : "Co-teacher"}</td>
                <td>${row.is_owner ? "" : `<button class="danger" data-remove-cot="${row.teacher_id}">Remove</button>`}</td>
            </tr>
        `;
    });

    list.innerHTML = buildTable(["Teacher", "Role", ""], rows);
}

document.addEventListener("click", async function (event) {
    const target = event.target;

    const open = target.closest("[data-open-class]");
    if (open) {
        openClassDetail(open.dataset.openClass);
        return;
    }

    const del = target.closest("[data-delete-class]");
    if (del) {
        const cls = classCache.find(function (c) { return c.id === del.dataset.deleteClass; });
        if (!cls || !confirm("Delete class \"" + cls.name + "\"? This cannot be undone.")) {
            return;
        }
        const { error } = await supabaseClient.from("classes").delete().eq("id", cls.id);
        if (error) {
            alert("Could not delete the class. Please try again.");
            return;
        }
        if (openClass && openClass.id === cls.id) {
            openClass = null;
            document.getElementById("class-detail").innerHTML = "";
        }
        loadClassList();
        return;
    }

    const tab = target.closest("[data-tab]");
    if (tab) {
        showTab(tab.dataset.tab);
        return;
    }

    const newCode = target.closest("[data-new-code]");
    if (newCode) {
        for (let attempt = 0; attempt < 4; attempt++) {
            const { error } = await supabaseClient
                .from("classes")
                .update({ code: makeCode() })
                .eq("id", newCode.dataset.newCode);

            if (!error) {
                loadClassList();
                alert("A new class code was created. The old code no longer works.");
                return;
            }

            if (error.code !== "23505") {
                break;
            }
        }

        alert("Could not create a new code. Please try again.");
        return;
    }

    const remove = target.closest("[data-cdel]");
    if (remove) {
        if (!confirm("Remove this task?")) {
            return;
        }

        const { error } = await supabaseClient.from(remove.dataset.cdel).delete().eq("id", remove.dataset.id);

        if (error) {
            alert("Could not remove it. Please try again.");
            return;
        }

        loadAssignments();
        return;
    }

    const save = target.closest("[data-save-officer]");
    if (save) {
        const row = save.closest("tr");
        const get = function (name) {
            return row.querySelector('[data-f="' + name + '"]');
        };

        const { error } = await supabaseClient
            .from("class_members")
            .update({
                is_officer: get("is_officer").checked,
                officer_title: get("officer_title").value.trim(),
                can_attendance: get("can_attendance").checked,
                can_assignments: get("can_assignments").checked
            })
            .eq("class_id", openClass.id)
            .eq("student_id", save.dataset.saveOfficer);

        showStatus(
            "officer-status",
            error ? "Could not save. Please try again." : "Officer settings saved.",
            Boolean(error)
        );
        return;
    }

    const cot = target.closest("[data-remove-cot]");
    if (cot) {
        if (!confirm("Remove this teacher from the class?")) {
            return;
        }

        const { error } = await supabaseClient
            .from("class_teachers")
            .delete()
            .eq("class_id", openClass.id)
            .eq("teacher_id", cot.dataset.removeCot);

        if (error) {
            alert("Could not remove the teacher. Please try again.");
            return;
        }

        loadCoTeachers();
    }
});