
document.addEventListener("DOMContentLoaded", function () {

    // ELEMENTS
    const $ = (id) => document.getElementById(id);

    // DATA STORAGE
    let students = loadData("smartStudents", []);
    let attendance = loadData("smartAttendance", {});
    let draft = {};

    function loadData(key, fallback) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : fallback;
        } catch (error) {
            return fallback;
        }
    }

    function saveData() {
        try {
            localStorage.setItem("smartStudents", JSON.stringify(students));
            localStorage.setItem("smartAttendance", JSON.stringify(attendance));
            return true;
        } catch (error) {
            showToast("Unable to save data. Browser storage may be full.");
            return false;
        }
    }

    // DATE
    function localDate() {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function displayDate() {
        $("todayDate").textContent =
            new Date().toLocaleDateString("en-US", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric"
            });
    }

    displayDate();

    $("attendanceDate").value = localDate();

    // TOAST MESSAGE
    let toastTimer;

    function showToast(message) {
        const toast = $("toast");
        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, 2500);
    }

    // PAGE NAVIGATION
    const pageTitles = {
        dashboard: "Dashboard",
        students: "Students Management",
        attendance: "Attendance Management",
        reports: "Attendance Reports",
        settings: "Settings"
    };

    function openPage(pageName) {
        const target = $(pageName);

        if (!target) return;

        document.querySelectorAll(".page").forEach(page => {
            page.classList.remove("active");
        });

        target.classList.add("active");

        document.querySelectorAll(".nav-link").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.page === pageName
            );
        });

        $("pageHeading").textContent = pageTitles[pageName];

        if (pageName === "dashboard") renderDashboard();
        if (pageName === "students") renderStudents();
        if (pageName === "attendance") renderAttendance();
        if (pageName === "reports") renderReports();

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    document.querySelectorAll(".nav-link").forEach(button => {
        button.addEventListener("click", () => {
            openPage(button.dataset.page);
        });
    });

    document.querySelectorAll("[data-goto]").forEach(button => {
        button.addEventListener("click", () => {
            openPage(button.dataset.goto);
        });
    });

    // STUDENT MODAL
    function openModal() {
        $("studentModal").classList.add("show");
    }

    function closeModal() {
        $("studentModal").classList.remove("show");
        $("studentForm").reset();
        $("editStudentId").value = "";
        $("modalTitle").textContent = "Add New Student";
        $("submitStudent").textContent = "Save Student";
    }

    $("openStudentModal").addEventListener("click", () => {
        closeModal();
        openModal();
    });

    $("closeStudentModal").addEventListener("click", closeModal);
    $("cancelStudent").addEventListener("click", closeModal);

    $("studentModal").addEventListener("click", event => {
        if (event.target === $("studentModal")) {
            closeModal();
        }
    });

    // ADD OR UPDATE STUDENT
    $("studentForm").addEventListener("submit", function (event) {
        event.preventDefault();

        const id = $("editStudentId").value;

        const student = {
            id: id || String(Date.now()),
            name: $("studentName").value.trim(),
            roll: $("rollNumber").value.trim(),
            email: $("studentEmail").value.trim(),
            department: $("department").value.trim(),
            semester: $("semester").value
        };

        if (!student.name || !student.roll ||
            !student.email || !student.department ||
            !student.semester) {
            showToast("Please complete all fields.");
            return;
        }

        const duplicate = students.some(item =>
            item.roll.toLowerCase() === student.roll.toLowerCase() &&
            item.id !== id
        );

        if (duplicate) {
            showToast("This roll number already exists!");
            return;
        }

        if (id) {
            const index = students.findIndex(item => item.id === id);

            if (index !== -1) {
                students[index] = student;
            }

            showToast("Student updated successfully!");
        } else {
            students.push(student);
            showToast("Student added successfully!");
        }

        if (!saveData()) return;

        closeModal();
        renderAll();
    });

    // STUDENT TABLE
    function renderStudents(search = "") {
        const tbody = $("studentTableBody");
        const query = search.toLowerCase();

        const filtered = students.filter(student =>
            student.name.toLowerCase().includes(query) ||
            student.roll.toLowerCase().includes(query) ||
            student.email.toLowerCase().includes(query) ||
            student.department.toLowerCase().includes(query)
        );

        $("studentRecordCount").textContent =
            `${filtered.length} Students`;

        if (filtered.length === 0) {
            tbody.innerHTML =
                `<tr><td colspan="6" class="empty-row">
                No students found. Click Add Student to register.
                </td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map(student => `
            <tr>
                <td class="student-name">${escapeHTML(student.name)}</td>
                <td>${escapeHTML(student.roll)}</td>
                <td>${escapeHTML(student.email)}</td>
                <td>${escapeHTML(student.department)}</td>
                <td>${escapeHTML(student.semester)}</td>
                <td>
                    <button class="action-btn"
                        data-action="edit"
                        data-id="${escapeHTML(student.id)}">
                        Edit
                    </button>
                    <button class="action-btn delete-btn"
                        data-action="delete"
                        data-id="${escapeHTML(student.id)}">
                        Delete
                    </button>
                </td>
            </tr>
        `).join("");
    }

    // SAFE HTML TEXT
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    // SEARCH STUDENTS
    $("studentSearch").addEventListener("input", event => {
        renderStudents(event.target.value);
    });

    // EDIT AND DELETE
    $("studentTableBody").addEventListener("click", function (event) {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const id = button.dataset.id;
        const student = students.find(item => item.id === id);

        if (!student) return;

        if (button.dataset.action === "edit") {
            $("editStudentId").value = student.id;
            $("studentName").value = student.name;
            $("rollNumber").value = student.roll;
            $("studentEmail").value = student.email;
            $("department").value = student.department;
            $("semester").value = student.semester;

            $("modalTitle").textContent = "Edit Student";
            $("submitStudent").textContent = "Update Student";

            openModal();
        }

        if (button.dataset.action === "delete") {
            const confirmed = confirm(
                "Are you sure you want to delete this student?"
            );

            if (!confirmed) return;

            students = students.filter(item => item.id !== id);

            Object.keys(attendance).forEach(date => {
                if (attendance[date]) {
                    delete attendance[date][id];
                }
            });

            delete draft[id];

            if (!saveData()) return;

            showToast("Student deleted successfully!");
            renderAll();
        }
    });

    // ATTENDANCE MANAGEMENT
    function getSelectedDate() {
        return $("attendanceDate").value || localDate();
    }

    function loadDraft() {
        const date = getSelectedDate();
        draft = { ...(attendance[date] || {}) };
    }

    function renderAttendance(search = "") {
        const tbody = $("attendanceTableBody");
        const query = search.toLowerCase();

        loadDraft();

        if (students.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-row">
                        No students registered. Add students first.
                    </td>
                </tr>`;
            updateAttendanceSummary();
            return;
        }

        const filtered = students.filter(student =>
            student.name.toLowerCase().includes(query) ||
            student.roll.toLowerCase().includes(query)
        );

        if (filtered.length === 0) {
            tbody.innerHTML = `
                <tr><td colspan="4" class="empty-row">
                No matching students found.
                </td></tr>`;
            updateAttendanceSummary();
            return;
        }

        tbody.innerHTML = filtered.map(student => {
            const status = draft[student.id] || "";

            return `
                <tr>
                    <td class="student-name">
                        ${escapeHTML(student.name)}
                    </td>
                    <td>${escapeHTML(student.roll)}</td>
                    <td>${escapeHTML(student.department)}</td>
                    <td>
                        <select class="status-select"
                            data-student-id="${escapeHTML(student.id)}">
                            <option value="" ${status === "" ? "selected" : ""}>
                                Select Status
                            </option>
                            <option value="Present"
                                ${status === "Present" ? "selected" : ""}>
                                Present
                            </option>
                            <option value="Absent"
                                ${status === "Absent" ? "selected" : ""}>
                                Absent
                            </option>
                            <option value="Late"
                                ${status === "Late" ? "selected" : ""}>
                                Late
                            </option>
                        </select>
                    </td>
                </tr>
            `;
        }).join("");

        updateAttendanceSummary();
    }

    $("attendanceTableBody").addEventListener("change", event => {
        const select = event.target.closest(".status-select");

        if (!select) return;

        const id = select.dataset.studentId;

        if (select.value) {
            draft[id] = select.value;
        } else {
            delete draft[id];
        }

        updateAttendanceSummary();
    });

    function updateAttendanceSummary() {
        let present = 0;
        let absent = 0;
        let late = 0;

        students.forEach(student => {
            const status = draft[student.id];

            if (status === "Present") present++;
            if (status === "Absent") absent++;
            if (status === "Late") late++;
        });

        $("attPresent").textContent = present;
        $("attAbsent").textContent = absent;
        $("attLate").textContent = late;
        $("attUnmarked").textContent =
            Math.max(0, students.length - present - absent - late);
    }

    $("attendanceDate").addEventListener("change", () => {
        $("attendanceSearch").value = "";
        renderAttendance();
    });

    $("attendanceSearch").addEventListener("input", event => {
        renderAttendance(event.target.value);
    });

    $("saveAttendance").addEventListener("click", () => {
        if (students.length === 0) {
            showToast("Please add students first.");
            return;
        }

        const date = getSelectedDate();

        attendance[date] = { ...draft };

        if (!saveData()) return;

        showToast("Attendance saved successfully!");
        renderDashboard();
        renderReports();
        updateAttendanceSummary();
    });

    // DASHBOARD
    function renderDashboard() {
        const today = localDate();
        const todayRecords = attendance[today] || {};

        const present = students.filter(s =>
            todayRecords[s.id] === "Present"
        ).length;

        const absent = students.filter(s =>
            todayRecords[s.id] === "Absent"
        ).length;

        const rate = students.length
            ? Math.round((present / students.length) * 100)
            : 0;

        $("totalStudents").textContent = students.length;
        $("presentCount").textContent = present;
        $("absentCount").textContent = absent;
        $("attendanceRate").textContent = rate + "%";

        const recent = students.slice(-5).reverse();
        const tbody = $("recentStudents");

        if (recent.length === 0) {
            tbody.innerHTML = `
                <tr><td colspan="4" class="empty-row">
                No students registered yet.
                </td></tr>`;
            return;
        }

        tbody.innerHTML = recent.map(student => `
            <tr>
                <td class="student-name">${escapeHTML(student.name)}</td>
                <td>${escapeHTML(student.roll)}</td>
                <td>${escapeHTML(student.department)}</td>
                <td>${escapeHTML(student.semester)}</td>
            </tr>
        `).join("");
    }

    // REPORTS
    function getReportRecords() {
        const records = [];

        Object.keys(attendance).sort().reverse().forEach(date => {
            const dayRecords = attendance[date] || {};

            Object.keys(dayRecords).forEach(id => {
                const student = students.find(s => s.id === id);

                if (!student) return;

                records.push({
                    date,
                    name: student.name,
                    roll: student.roll,
                    status: dayRecords[id]
                });
            });
        });

        return records;
    }

    function renderReports() {
        const records = getReportRecords();

        $("reportRecords").textContent = records.length;
        $("reportPresent").textContent =
            records.filter(r => r.status === "Present").length;
        $("reportAbsent").textContent =
            records.filter(r => r.status === "Absent").length;
        $("reportLate").textContent =
            records.filter(r => r.status === "Late").length;

        const tbody = $("reportTableBody");

        if (records.length === 0) {
            tbody.innerHTML = `
                <tr><td colspan="4" class="empty-row">
                No attendance records available.
                </td></tr>`;
            return;
        }

        tbody.innerHTML = records.map(record => {
            const statusClass = {
                Present: "status-present",
                Absent: "status-absent",
                Late: "status-late"
            }[record.status] || "";

            return `
                <tr>
                    <td>${escapeHTML(record.date)}</td>
                    <td class="student-name">${escapeHTML(record.name)}</td>
                    <td>${escapeHTML(record.roll)}</td>
                    <td>
                        <span class="status-badge ${statusClass}">
                            ${escapeHTML(record.status)}
                        </span>
                    </td>
                </tr>
            `;
        }).join("");
    }

    // EXPORT REPORT TO CSV
    $("exportReport").addEventListener("click", () => {
        const records = getReportRecords();

        if (records.length === 0) {
            showToast("No records available to export.");
            return;
        }

        const rows = [
            ["Date", "Student Name", "Roll Number", "Status"],
            ...records.map(r => [r.date, r.name, r.roll, r.status])
        ];

        const csv = rows.map(row =>
            row.map(value =>
                `"${String(value).replace(/"/g, '""')}"`
            ).join(",")
        ).join("\n");

        const blob = new Blob(["\uFEFF" + csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "attendance-report.csv";
        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

        showToast("Report exported successfully!");
    });

    // CLEAR DATA
    $("clearData").addEventListener("click", () => {
        const confirmed = confirm(
            "This will permanently delete all saved students and attendance records. Continue?"
        );

        if (!confirmed) return;

        students = [];
        attendance = {};
        draft = {};

        if (!saveData()) return;

        showToast("All data cleared successfully!");
        renderAll();
        openPage("dashboard");
    });

    // REFRESH ALL SECTIONS
    function renderAll() {
        renderDashboard();
        renderStudents($("studentSearch").value);
        renderAttendance();
        renderReports();
    }

    // INITIALIZE WEBSITE
    renderAll();

});
