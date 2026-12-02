async function getPostableClasses() {
    const { data: classes } = await supabaseClient.from("classes").select("id, name").order("name");
    const all = classes || [];

    if (currentRole === "teacher") {
        return all;
    }

    const { data: mine } = await supabaseClient
        .from("class_members")
        .select("class_id, is_officer, can_assignments")
        .eq("student_id", currentUserId);

    const allowed = (mine || [])
        .filter(function (row) { return row.is_officer && row.can_assignments; })
        .map(function (row) { return row.class_id; });

    return all.filter(function (item) {
        return allowed.indexOf(item.id) !== -1;
    });
}

async function renderAnnouncements() {
    const content = document.getElementById("main-content");
    const teacher = currentRole === "teacher";
    const targets = await getPostableClasses();
    const canPost = teacher || targets.length > 0;

    const options =
        (teacher ? `<option value="">Whole school</option>` : "") +
        targets.map(function (item) {
            return `<option value="${item.id}">${safe(item.name)}</option>`;
        }).join("");

    content.innerHTML = `
        <h2>Announcements</h2>
        <p>${canPost
            ? "Post updates for the whole school or for a class. Students see school-wide posts and posts from their own classes."
            : "School-wide announcements and updates from your classes."}</p>

        ${canPost ? `
        <form id="ann-form" class="grid-form">
            <input type="text" id="ann-title" placeholder="Title" required>
            <select id="ann-target">${options}</select>
            ${teacher ? `<label class="check"><input type="checkbox" id="ann-pin"> Pin to top</label>` : ""}
            <textarea id="ann-body" placeholder="Write your announcement" required></textarea>
            <button type="submit">Post announcement</button>
        </form>
        <p id="ann-status" class="status"></p>
        ` : ""}

        <div id="ann-list"></div>
    `;

    if (canPost) {
        document.getElementById("ann-form").addEventListener("submit", postAnnouncement);
    }

    loadAnnouncements("ann-list", 0, true);
}

async function postAnnouncement(event) {
    event.preventDefault();

    const pin = document.getElementById("ann-pin");

    const { error } = await supabaseClient.from("announcements").insert({
        title: field("ann-title"),
        body: field("ann-body"),
        class_id: field("ann-target") || null,
        pinned: pin ? pin.checked : false,
        created_by: currentUserId,
        author_name: currentProfile.full_name
    });

    if (error) {
        showStatus("ann-status", "Could not post the announcement. Please try again.", true);
        return;
    }

    document.getElementById("ann-form").reset();
    showStatus("ann-status", "Announcement posted.", false);
    loadAnnouncements("ann-list", 0, true);
}

async function loadAnnouncements(targetId, limit, withActions) {
    const box = document.getElementById(targetId);

    if (!box) {
        return;
    }

    let query = supabaseClient
        .from("announcements")
        .select("*, classes(name)")
        .order("pinned", { ascending: false })
        .order("created_at", { ascending: false });

    if (limit) {
        query = query.limit(limit);
    }

    const { data, error } = await query;

    if (error) {
        box.innerHTML = `<p class="empty">Could not load announcements.</p>`;
        return;
    }

    if (data.length === 0) {
        box.innerHTML = `<p class="empty">No announcements yet.</p>`;
        return;
    }

    box.innerHTML = data.map(function (row) {
        const mine = row.created_by === currentUserId;
        const canRemove = withActions && (mine || currentRole === "teacher");
        const canPin = withActions && currentRole === "teacher";

        return `
            <div class="report-card">
                <div class="report-top">
                    <span class="badge ${row.class_id ? "" : "approved"}">${row.class_id ? safe(row.classes ? row.classes.name : "Class") : "School-wide"}</span>
                    ${row.pinned ? `<span class="badge new">Pinned</span>` : ""}
                    <span class="hint">${row.created_at.slice(0, 10)} by ${safe(row.author_name)}</span>
                </div>
                <h4>${safe(row.title)}</h4>
                <p>${safe(row.body)}</p>
                ${canPin || canRemove ? `
                <div class="report-top" style="margin:8px 0 0">
                    ${canPin ? `<button class="ghost" data-ann-pin="${row.id}" data-pinned="${row.pinned}">${row.pinned ? "Unpin" : "Pin"}</button>` : ""}
                    ${canRemove ? `<button class="danger" data-ann-del="${row.id}">Remove</button>` : ""}
                </div>` : ""}
            </div>
        `;
    }).join("");
}

document.addEventListener("click", async function (event) {
    const pin = event.target.closest("[data-ann-pin]");

    if (pin) {
        const { error } = await supabaseClient
            .from("announcements")
            .update({ pinned: pin.dataset.pinned !== "true" })
            .eq("id", pin.dataset.annPin);

        if (error) {
            toast("Could not update the announcement. Please try again.");
            return;
        }

        loadAnnouncements("ann-list", 0, true);
        return;
    }

    const remove = event.target.closest("[data-ann-del]");

    if (remove) {
        if (!await askConfirm("Remove this announcement?")) {
            return;
        }

        const { error } = await supabaseClient.from("announcements").delete().eq("id", remove.dataset.annDel);

        if (error) {
            toast("Could not remove it. You can only remove announcements you are allowed to manage.");
            return;
        }

        loadAnnouncements("ann-list", 0, true);
    }
});