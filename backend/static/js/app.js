/* ==========================================
   IMPC H-8/2 PORTAL - APPLICATION SCRIPT
   ========================================== */

// Global state variables
let DB = {};
let currentUser = null;
let currentRole = 'student'; // 'student', 'teacher', or 'admin'
let activeChart1 = null;
let activeChart2 = null;
let editingTeacherId = null;
let editingClassOldName = null;
let editingStudentId = null;
let activeReportTab = 'attendance';






loadStudents();

// Initial Seeding Data
const INITIAL_TEACHERS = [
    { id: 't1', email: 'shahid@impch8.edu.pk', username: 'shahid', name: 'Prof. John Miller', password: 'password123', subjects: ['Mathematics', 'Computer Science'], classes: ['Grade 11 - A', 'Grade 12 - A'] },
    { id: 't2', email: 'shahid@impch8.edu.pk', username: 'shahid', name: 'Dr. Sarah Connor', password: 'password123', subjects: ['Physics', 'Chemistry'], classes: ['Grade 11 - A', 'Grade 11 - B'] },
    { id: 't3', email: 'shahid@impch8.edu.pk', username: 'shahid', name: 'Prof. Emma Watson', password: 'password123', subjects: ['English'], classes: ['Grade 11 - A', 'Grade 12 - A'] }
];

const INITIAL_STUDENTS = [
    { id: 's1', rollNo: '101', email: 'alice@apex.edu', username: 'alice', name: 'Alice Smith', password: 'password123', classSection: 'Grade 11 - A', enrollmentStatus: 'Active', reAdmitDate: null },
    { id: 's2', rollNo: '102', email: 'bob@apex.edu', username: 'bob', name: 'Bob Johnson', password: 'password123', classSection: 'Grade 11 - A', enrollmentStatus: 'Active', reAdmitDate: null },
    { id: 's3', rollNo: '103', email: 'charlie@apex.edu', username: 'charlie', name: 'Charlie Brown', password: 'password123', classSection: 'Grade 11 - A', enrollmentStatus: 'Active', reAdmitDate: null },
    { id: 's4', rollNo: '104', email: 'diana@apex.edu', username: 'diana', name: 'Diana Prince', password: 'password123', classSection: 'Grade 11 - A', enrollmentStatus: 'Active', reAdmitDate: null },
    { id: 's5', rollNo: '201', email: 'evan@apex.edu', username: 'evan', name: 'Evan Wright', password: 'password123', classSection: 'Grade 12 - A', enrollmentStatus: 'Active', reAdmitDate: null }
];

const SUBJECTS = ['Mathematics', 'Computer Science', 'Physics', 'Chemistry', 'English'];
const CLASSES = ['Grade 11 - A', 'Grade 11 - B', 'Grade 12 - A'];
const EXAM_TYPES = ['Weekly Test', 'Monthly Test', 'Sendup Exam', 'Preboard Exam'];

// Initialize Database
function initDatabase() {
    const savedDB = localStorage.getItem('apex_portal_db');
    if (savedDB) {
        DB = JSON.parse(savedDB);
        if (!DB.subjects) DB.subjects = SUBJECTS;
        if (!DB.classes) DB.classes = CLASSES;
        if (!DB.disciplinaryActions) DB.disciplinaryActions = [];

        DB.students.forEach(s => {
            if (!s.enrollmentStatus) s.enrollmentStatus = 'Active';
            if (s.reAdmitDate === undefined) s.reAdmitDate = null;
        });
    } else {
        DB = {
            teachers: INITIAL_TEACHERS,
            students: INITIAL_STUDENTS,
            subjects: SUBJECTS,
            classes: CLASSES,
            attendance: [],
            grades: [],
            disciplinaryActions: []
        };

        seedMockData();
        saveDB();
    }
    // Check and calculate warnings for all students on load
    DB.students.forEach(s => evaluateAttendanceAndDisciplineWarnings(s.id));
}

// Save database helper
function saveDB() {
    localStorage.setItem('apex_portal_db', JSON.stringify(DB));
}

// Generate realistic mock records for attendance and grades
function seedMockData() {
    const dates = [];
    const today = new Date();

    // Create dates for the last 15 weekdays
    let datePtr = new Date(today);
    datePtr.setDate(datePtr.getDate() - 25);
    while (dates.length < 15) {
        const day = datePtr.getDay();
        if (day !== 0 && day !== 6) { // Exclude weekends
            dates.push(new Date(datePtr).toISOString().split('T')[0]);
        }
        datePtr.setDate(datePtr.getDate() + 1);
    }

    const class11Students = DB.students.filter(s => s.classSection === 'Grade 11 - A');

    // Seed Attendance
    const attendancePatterns = {
        s1: 0.93,
        s2: 0.67, // Bob has 67%
        s3: 0.80,
        s4: 1.00
    };

    dates.forEach(date => {
        DB.subjects.forEach(sub => {
            class11Students.forEach(student => {
                const threshold = attendancePatterns[student.id] || 0.85;
                let status = 'Present';
                const rand = Math.random();
                if (rand > threshold) {
                    status = rand > 0.96 ? 'Struck Off' : 'Absent';
                }

                DB.attendance.push({
                    studentId: student.id,
                    rollNo: student.rollNo,
                    studentName: student.name,
                    classSection: student.classSection,
                    subject: sub,
                    date: date,
                    status: status
                });
            });
        });
    });

    // Seed Grades
    const examDates = {
        'Weekly Test': [dates[2], dates[6], dates[10]],
        'Monthly Test': [dates[4], dates[12]],
        'Sendup Exam': [dates[14]]
    };

    const studentGradeProfiles = {
        s1: { base: 88, variance: 8 },  // Alice: high
        s2: { base: 64, variance: 12 }, // Bob: passing/struggling
        s3: { base: 74, variance: 10 }, // Charlie: average
        s4: { base: 94, variance: 5 }   // Diana: excellent
    };

    Object.entries(examDates).forEach(([examType, datesList]) => {
        datesList.forEach((date, index) => {
            DB.subjects.forEach(subject => {
                class11Students.forEach(student => {
                    const profile = studentGradeProfiles[student.id] || { base: 75, variance: 10 };
                    let pct = profile.base + (Math.random() * profile.variance * 2 - profile.variance);
                    pct = Math.min(100, Math.max(30, Math.round(pct)));

                    const maxMarks = 100;
                    const marksObtained = Math.round((pct / 100) * maxMarks);

                    let feedback = 'Good effort.';
                    if (pct >= 90) feedback = 'Excellent performance! Keep it up.';
                    else if (pct < 50) feedback = 'Needs significant improvement. Please schedule a tutoring session.';
                    else if (pct < 70) feedback = 'Needs improvement. Focus on core concepts.';

                    DB.grades.push({
                        studentId: student.id,
                        rollNo: student.rollNo,
                        studentName: student.name,
                        classSection: student.classSection,
                        subject: subject,
                        examType: examType,
                        date: date,
                        marksObtained: marksObtained,
                        maxMarks: maxMarks,
                        feedback: feedback
                    });
                });
            });
        });
    });

    // Seed Evan (s5) in Grade 12 - A
    const evanSubjects = ['Mathematics', 'Computer Science', 'English'];
    dates.forEach(date => {
        evanSubjects.forEach(sub => {
            DB.attendance.push({
                studentId: 's5',
                rollNo: '201',
                studentName: 'Evan Wright',
                classSection: 'Grade 12 - A',
                subject: sub,
                date: date,
                status: Math.random() < 0.88 ? 'Present' : 'Absent'
            });
        });
    });

    evanSubjects.forEach(sub => {
        // Seed Weekly Tests
        examDates['Weekly Test'].forEach(date => {
            DB.grades.push({
                studentId: 's5',
                rollNo: '201',
                studentName: 'Evan Wright',
                classSection: 'Grade 12 - A',
                subject: sub,
                examType: 'Weekly Test',
                date: date,
                marksObtained: Math.round(75 + Math.random() * 20),
                maxMarks: 100,
                feedback: 'Keep it up.'
            });
        });
    });

    // Seed Disciplinary Records
    DB.disciplinaryActions.push(
        {
            id: 'd1',
            studentId: 's1',
            rollNo: '101',
            studentName: 'Alice Smith',
            classSection: 'Grade 11 - A',
            actionType: 'Warning',
            date: dates[5],
            details: 'Late arrival to Chemistry class and cell phone usage in lecture hall.',
            loggedBy: 'Dr. Sarah Connor'
        },
        {
            id: 'd2',
            studentId: 's2',
            rollNo: '102',
            studentName: 'Bob Johnson',
            classSection: 'Grade 11 - A',
            actionType: 'Fine',
            date: dates[8],
            details: 'Fined $20 for failing to return library books on time after multiple conduct alerts.',
            loggedBy: 'Administrator'
        }
    );
}

// Page Load Setup
document.addEventListener('DOMContentLoaded', () => {
    initDatabase();
    checkActiveSession();


    // Default attendance dates
    const attDateInput = document.getElementById('teacher-select-date-attendance');
    const examDateInput = document.getElementById('teacher-exam-date');
    const discDateInput = document.getElementById('disciplinary-date');
    const tDiscDateInput = document.getElementById('teacher-disciplinary-date');
    if (attDateInput) attDateInput.valueAsDate = new Date();
    if (examDateInput) examDateInput.valueAsDate = new Date();
    if (discDateInput) discDateInput.valueAsDate = new Date();
    if (tDiscDateInput) tDiscDateInput.valueAsDate = new Date();

    // Listen for Escape key on mobile drawer
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const sidebar = document.querySelector('.sidebar');
            if (sidebar.classList.contains('active')) {
                toggleMobileSidebar();
            }
        }
    });
});

// Check Session
function checkActiveSession() {
    const userJson = sessionStorage.getItem('apex_portal_current_user');
    if (userJson) {
        currentUser = JSON.parse(userJson);
        currentRole = currentUser.role;
        showDashboard();
    } else {
        showLogin();
    }
}

// ==========================================
// AUTHENTICATION LOGIC
// ==========================================
function switchLoginRole(role) {
    currentRole = role;
    document.getElementById('tab-student').classList.toggle('active', role === 'student');
    document.getElementById('tab-teacher').classList.toggle('active', role === 'teacher');
    document.getElementById('tab-admin').classList.toggle('active', role === 'admin');
    document.getElementById('login-error').textContent = '';

    const usernameInput = document.getElementById('username');
    if (role === 'student') {
        usernameInput.placeholder = 'Enter student username (e.g. ali)';
    } else if (role === 'teacher') {
        usernameInput.placeholder = 'Enter teacher username (e.g. shahid)';
    } else {
        usernameInput.placeholder = 'Enter admin username (e.g. admin)';
    }
}

function handleLogin(e) {
    e.preventDefault();
    const usernameVal = document.getElementById('username').value.trim().toLowerCase();
    const passwordVal = document.getElementById('password').value;
    const errorEl = document.getElementById('login-error');

    let user = null;

    if (currentRole === 'student') {
        user = DB.students.find(s => s.username === usernameVal || s.email === usernameVal);
    } else if (currentRole === 'teacher') {
        user = DB.teachers.find(t => t.username === usernameVal || t.email === usernameVal);
    } else if (currentRole === 'admin') {
        if (usernameVal === 'admin' && passwordVal === 'password123') {
            user = { id: 'admin', name: 'Administrator', username: 'admin', role: 'admin' };
        }
    }

    if (user && (currentRole === 'admin' || user.password === passwordVal)) {
        currentUser = { ...user, role: currentRole };
        sessionStorage.setItem('apex_portal_current_user', JSON.stringify(currentUser));
        showToast(`Welcome back, ${user.name}!`);
        showDashboard();
    } else {
        errorEl.textContent = 'Invalid credentials. Please check your username/password.';
    }
}



function handleLogout() {
    sessionStorage.removeItem('apex_portal_current_user');
    currentUser = null;
    showToast('Logged out successfully');
    showLogin();
}



// ==========================================
// NAVIGATION & VIEW SWITCHING
// ==========================================
function showLogin() {
    document.getElementById('login-container').classList.remove('hidden');
    document.getElementById('portal-container').classList.add('hidden');

    // Clear inputs
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    document.getElementById('login-error').textContent = '';
}

function showDashboard() {
    document.getElementById('login-container').classList.add('hidden');
    document.getElementById('portal-container').classList.remove('hidden');

    document.getElementById('user-display-name').textContent = currentUser.name;

    let badgeClass = 'badge-success';
    if (currentUser.role === 'teacher') badgeClass = 'badge-primary';
    else if (currentUser.role === 'admin') badgeClass = 'badge-danger';

    document.getElementById('user-role-badge').className = `badge ${badgeClass}`;
    document.getElementById('user-role-badge').textContent = currentUser.role;

    const initials = currentUser.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    document.getElementById('user-avatar').textContent = initials;

    document.getElementById('menu-student').classList.add('hidden');
    document.getElementById('menu-teacher').classList.add('hidden');
    document.getElementById('menu-admin').classList.add('hidden');

    if (currentUser.role === 'student') {
        document.getElementById('menu-student').classList.remove('hidden');
        navigate('student-dashboard');
    } else if (currentUser.role === 'teacher') {
        document.getElementById('menu-teacher').classList.remove('hidden');
        populateTeacherFilters();
        navigate('teacher-dashboard');
    } else if (currentUser.role === 'admin') {
        document.getElementById('menu-admin').classList.remove('hidden');
        navigate('admin-dashboard');
    }
}

function navigate(pageId) {
    const pages = document.querySelectorAll('.dashboard-page');
    pages.forEach(p => p.classList.add('hidden'));

    const pageEl = document.getElementById(`page-${pageId}`);
    if (pageEl) {
        pageEl.classList.remove('hidden');
    }

    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
        const onClickAttr = item.getAttribute('onclick');
        if (onClickAttr && onClickAttr.includes(`'${pageId}'`)) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    const sidebar = document.querySelector('.sidebar');
    if (sidebar.classList.contains('active')) {
        sidebar.classList.remove('active');
    }

    if (pageId === 'student-dashboard') loadStudentDashboard();
    else if (pageId === 'student-attendance') loadStudentAttendanceDetails();
    else if (pageId === 'student-grades') loadStudentGradesDetails();
    else if (pageId === 'teacher-dashboard') loadTeacherDashboard();
    else if (pageId === 'teacher-attendance') loadAttendanceRegister();
    else if (pageId === 'teacher-grades') loadGradeBook();
    else if (pageId === 'teacher-students') renderStudentRoster();
    else if (pageId === 'teacher-disciplinary') loadTeacherDisciplinary();
    else if (pageId === 'admin-dashboard') loadAdminDashboard();
    else if (pageId === 'admin-teachers') loadAdminTeachers();
    else if (pageId === 'admin-classes') loadAdminClasses();
    else if (pageId === 'admin-students') loadAdminStudents();
    else if (pageId === 'admin-subjects') loadAdminSubjects();
    else if (pageId === 'admin-disciplinary') loadAdminDisciplinary();
    else if (pageId === 'reports') loadReports();
}

function toggleMobileSidebar() {
    const sidebar = document.querySelector('.sidebar');
    sidebar.classList.toggle('active');
}

// ==========================================
// STUDENT LOGIC & VIEWS
// ==========================================

// Calculate details for student's attendance
function calculateStudentAttendance(studentId) {
    const student = DB.students.find(s => s.id === studentId);
    let records = DB.attendance.filter(r => r.studentId === studentId);

    if (student && student.reAdmitDate) {
        records = records.filter(r => new Date(r.date) >= new Date(student.reAdmitDate));
    }

    if (records.length === 0) return { overall: 0, subjects: {} };

    const overallPresent = records.filter(r => r.status === 'Present').length;
    const overallPercent = Math.round((overallPresent / records.length) * 100);

    // Auto Struck Off evaluation is handled by evaluateAttendanceAndDisciplineWarnings(studentId)

    const subjectBreakdown = {};
    const studentSubjects = [...new Set(records.map(r => r.subject))];

    studentSubjects.forEach(sub => {
        const subRecords = records.filter(r => r.subject === sub);
        const present = subRecords.filter(r => r.status === 'Present').length;
        const total = subRecords.length;
        const percentage = Math.round((present / total) * 100);

        subjectBreakdown[sub] = {
            present,
            total,
            percentage
        };
    });

    return {
        overall: overallPercent,
        subjects: subjectBreakdown
    };
}

// Dynamically determine the subjects a student is enrolled in based on teachers assigned to their class
function getStudentActiveSubjects(student) {
    const studentClassSubjects = [...new Set(DB.teachers.filter(t => t.classes.includes(student.classSection)).flatMap(t => t.subjects))];
    return studentClassSubjects.length > 0 ? studentClassSubjects : DB.subjects;
}

function loadStudentDashboard() {
    document.querySelectorAll('.student-name-greet').forEach(el => el.textContent = currentUser.name);

    const student = DB.students.find(s => s.id === currentUser.id);
    const activeSubjects = getStudentActiveSubjects(student);

    // 1. Attendance Metrics
    const attendanceStats = calculateStudentAttendance(currentUser.id);
    document.getElementById('student-stat-attendance').textContent = `${attendanceStats.overall}%`;

    const attendanceValEl = document.getElementById('student-stat-attendance');
    if (attendanceStats.overall < 70) {
        attendanceValEl.style.color = 'var(--danger)';
    } else {
        attendanceValEl.style.color = 'var(--text-primary)';
    }

    let belowThreshold = false;
    const statusTextEl = document.getElementById('student-stat-attendance-status');
    if (attendanceStats.overall >= 70) {
        statusTextEl.className = 'status-indicator green-text';
        statusTextEl.innerHTML = `<i class="fa-solid fa-circle-check"></i> Meets compulsory 70% threshold`;
    } else {
        statusTextEl.className = 'status-indicator red-text';
        statusTextEl.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> Below warning threshold (<70%)`;
        belowThreshold = true;
    }

    // 2. Enrollment status
    const statusText = student ? student.enrollmentStatus : 'Active';
    const enrollEl = document.getElementById('student-stat-status');
    enrollEl.textContent = statusText;

    if (statusText === 'Struck Off') {
        enrollEl.style.color = 'var(--danger)';
        document.getElementById('student-stat-enrollment-notes').textContent = 'Suspended due to attendance or discipline';
    } else if (statusText === 'Re-admitted') {
        enrollEl.style.color = 'var(--accent-performance)';
        document.getElementById('student-stat-enrollment-notes').textContent = 'Re-enrolled after suspension';
    } else {
        enrollEl.style.color = 'var(--success)';
        document.getElementById('student-stat-enrollment-notes').textContent = 'Daily tracking active';
    }

    // 3. Grade Metrics
    const studentGrades = DB.grades.filter(g => g.studentId === currentUser.id);
    const avgGrade = studentGrades.length > 0
        ? Math.round(studentGrades.reduce((sum, g) => sum + (g.marksObtained / g.maxMarks * 100), 0) / studentGrades.length)
        : 0;
    document.getElementById('student-stat-grade').textContent = `${avgGrade}%`;

    // 4. Circular Progress Indicators Grid
    const circGrid = document.getElementById('student-dashboard-attendance-grid');
    circGrid.innerHTML = '';

    activeSubjects.forEach(sub => {
        const data = attendanceStats.subjects[sub] || { present: 0, total: 0, percentage: 0 };
        const isWarning = data.percentage < 70;
        if (isWarning) belowThreshold = true;

        const strokeColor = isWarning ? 'var(--danger)' : 'var(--accent-attendance)';
        const radius = 32;
        const circ = 2 * Math.PI * radius;
        const offset = circ - (data.percentage / 100) * circ;

        const card = document.createElement('div');
        card.className = 'progress-card';
        card.innerHTML = `
            <div class="circular-indicator">
                <svg>
                    <circle class="bg-ring" cx="35" cy="35" r="${radius}"></circle>
                    <circle class="val-ring" cx="35" cy="35" r="${radius}" 
                            style="stroke: ${strokeColor}; stroke-dashoffset: ${offset};"></circle>
                </svg>
                <div class="percentage-text" style="color: ${strokeColor};">${data.percentage}%</div>
            </div>
            <h4>${sub}</h4>
            <span>${data.present}/${data.total} Lectures</span>
        `;
        circGrid.appendChild(card);
    });

    const banner = document.getElementById('attendance-warning-banner');
    if (belowThreshold) {
        banner.classList.remove('hidden');
    } else {
        banner.classList.add('hidden');
    }

    // 5. Conduct History
    const myConductLogs = DB.disciplinaryActions.filter(a => a.studentId === currentUser.id);
    const conductBadge = document.getElementById('student-conduct-badge');
    const conductTableBody = document.getElementById('student-conduct-table-body');

    if (myConductLogs.length === 0) {
        conductBadge.className = 'badge badge-success';
        conductBadge.textContent = 'Good Conduct';
        conductTableBody.innerHTML = `<tr><td colspan="4" class="text-center green-text font-semibold">No disciplinary violations found. Clean conduct record.</td></tr>`;
    } else {
        conductBadge.className = 'badge badge-danger';
        conductBadge.textContent = `Conduct Alert (${myConductLogs.length})`;

        conductTableBody.innerHTML = myConductLogs.map(a => `
            <tr>
                <td><strong>${formatDate(a.date)}</strong></td>
                <td><span class="badge badge-danger">${a.actionType}</span></td>
                <td>${a.details}</td>
                <td>${a.loggedBy}</td>
            </tr>
        `).join('');
    }

    renderStudentTrendChart();
}

function loadStudentAttendanceDetails() {
    const student = DB.students.find(s => s.id === currentUser.id);
    const activeSubjects = getStudentActiveSubjects(student);

    const attendanceStats = calculateStudentAttendance(currentUser.id);
    document.getElementById('student-detail-overall-attendance').textContent = `${attendanceStats.overall}%`;
    document.getElementById('student-detail-overall-attendance').className = attendanceStats.overall >= 70 ? 'green-text' : 'red-text';

    const subList = document.getElementById('student-subject-attendance-list');
    subList.innerHTML = '';

    activeSubjects.forEach(sub => {
        const data = attendanceStats.subjects[sub] || { present: 0, total: 0, percentage: 0 };
        const isWarning = data.percentage < 70;
        const color = isWarning ? 'var(--danger)' : 'var(--accent-attendance)';

        const item = document.createElement('div');
        item.className = 'subject-attendance-item';
        item.innerHTML = `
            <div class="subject-info-col">
                <h4>${sub}</h4>
                <p>Compulsory Attendance</p>
            </div>
            <div class="attendance-progress-bar-container">
                <div class="progress-bar-track">
                    <div class="progress-bar-fill" style="width: ${data.percentage}%; background-color: ${color};"></div>
                </div>
            </div>
            <div class="subject-attendance-val-col">
                <h4 style="color: ${color};">${data.percentage}%</h4>
                <p>${data.present} of ${data.total} lectures</p>
            </div>
        `;
        subList.appendChild(item);
    });

    let myLogs = DB.attendance.filter(r => r.studentId === currentUser.id);
    if (student && student.reAdmitDate) {
        myLogs = myLogs.filter(r => new Date(r.date) >= new Date(student.reAdmitDate));
    }
    myLogs.sort((a, b) => new Date(b.date) - new Date(a.date));

    const tbody = document.getElementById('student-attendance-log-table');
    if (myLogs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center">No attendance logs available.</td></tr>`;
        return;
    }

    tbody.innerHTML = myLogs.map(r => {
        let statusBadge = 'badge-danger';
        if (r.status === 'Present') statusBadge = 'badge-success';
        else if (r.status === 'Struck Off') statusBadge = 'badge-warning';
        return `
            <tr>
                <td><strong>${formatDate(r.date)}</strong></td>
                <td>${r.subject}</td>
                <td><span class="badge ${statusBadge}">${r.status}</span></td>
                <td>10:00 AM - 11:00 AM</td>
            </tr>
        `;
    }).join('');
}

function loadStudentGradesDetails() {
    filterStudentGrades();
}

function filterStudentGrades() {
    const filterVal = document.getElementById('student-grade-filter-exam').value;
    const tbody = document.getElementById('student-grades-table');

    let filtered = DB.grades.filter(g => g.studentId === currentUser.id);
    if (filterVal !== 'all') {
        filtered = filtered.filter(g => g.examType === filterVal);
    }
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center">No exam records found matching the filter.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(g => {
        const pct = Math.round((g.marksObtained / g.maxMarks) * 100);
        let ratingBadge = 'badge-success';
        let ratingText = 'Excellent';

        if (pct < 50) {
            ratingBadge = 'badge-danger';
            ratingText = 'Poor';
        } else if (pct < 75) {
            ratingBadge = 'badge-warning';
            ratingText = 'Average';
        }

        return `
            <tr>
                <td><strong>${g.examType}</strong></td>
                <td>${g.subject}</td>
                <td>${formatDate(g.date)}</td>
                <td><span class="green-text font-semibold">${g.marksObtained}</span></td>
                <td>${g.maxMarks}</td>
                <td><strong>${pct}%</strong></td>
                <td><span class="badge ${ratingBadge}" title="${g.feedback}">${ratingText}</span></td>
            </tr>
        `;
    }).join('');
}

// ==========================================
// TEACHER LOGIC & VIEWS
// ==========================================

function populateTeacherFilters() {
    const tClasses = currentUser.classes || [];
    const tSubjects = currentUser.subjects || [];

    const classAttSelect = document.getElementById('teacher-select-class-attendance');
    const subAttSelect = document.getElementById('teacher-select-subject-attendance');

    const classGradeSelect = document.getElementById('teacher-select-class-grade');
    const subGradeSelect = document.getElementById('teacher-select-subject-grade');

    const classRosterSelect = document.getElementById('teacher-select-class-roster');

    if (tClasses.length === 0 || tSubjects.length === 0) {
        classAttSelect.innerHTML = `<option value="">No Classes Assigned</option>`;
        subAttSelect.innerHTML = `<option value="">No Subjects Assigned</option>`;
        classGradeSelect.innerHTML = `<option value="">No Classes Assigned</option>`;
        subGradeSelect.innerHTML = `<option value="">No Subjects Assigned</option>`;
        classRosterSelect.innerHTML = `<option value="">No Classes Assigned</option>`;
        return;
    }

    classAttSelect.innerHTML = tClasses.map(c => `<option value="${c}">${c}</option>`).join('');
    subAttSelect.innerHTML = tSubjects.map(s => `<option value="${s}">${s}</option>`).join('');

    classGradeSelect.innerHTML = tClasses.map(c => `<option value="${c}">${c}</option>`).join('');
    subGradeSelect.innerHTML = tSubjects.map(s => `<option value="${s}">${s}</option>`).join('');

    classRosterSelect.innerHTML = tClasses.map(c => `<option value="${c}">${c}</option>`).join('');
}

function loadTeacherDashboard() {
    document.querySelectorAll('.teacher-name-greet').forEach(el => el.textContent = currentUser.name);

    const teacherClasses = currentUser.classes || [];
    const teacherSubjects = currentUser.subjects || [];

    const assignedStudents = DB.students.filter(s => teacherClasses.includes(s.classSection));
    document.getElementById('teacher-stat-students').textContent = assignedStudents.length;

    const tAttendanceRecords = DB.attendance.filter(r =>
        teacherClasses.includes(r.classSection) && teacherSubjects.includes(r.subject)
    );

    const overallAttAvg = tAttendanceRecords.length > 0
        ? Math.round(tAttendanceRecords.filter(r => r.status === 'Present').length / tAttendanceRecords.length * 100)
        : 0;
    document.getElementById('teacher-stat-attendance').textContent = `${overallAttAvg}%`;

    const tGrades = DB.grades.filter(g =>
        teacherClasses.includes(g.classSection) && teacherSubjects.includes(g.subject)
    );
    const passingGrades = tGrades.filter(g => (g.marksObtained / g.maxMarks * 100) >= 50);
    const passingPct = tGrades.length > 0
        ? Math.round(passingGrades.length / tGrades.length * 100)
        : 0;
    document.getElementById('teacher-stat-passing').textContent = `${passingPct}%`;

    const warningTbody = document.getElementById('teacher-attendance-warnings-table');
    const warnings = [];

    assignedStudents.forEach(student => {
        teacherSubjects.forEach(subject => {
            const attStats = calculateStudentAttendance(student.id);
            const data = attStats.subjects[subject] || { percentage: 0 };

            // Strictly scope low attendance alert to teacher's subject
            if (data.percentage < 70 || student.enrollmentStatus === 'Struck Off') {
                warnings.push({
                    name: student.name,
                    subject: subject,
                    percentage: data.percentage,
                    status: student.enrollmentStatus
                });
            }
        });
    });

    if (warnings.length === 0) {
        warningTbody.innerHTML = `<tr><td colspan="5" class="text-center green-text font-semibold">All students meet the 70% compulsory threshold!</td></tr>`;
    } else {
        warningTbody.innerHTML = warnings.map(w => {
            let badgeClass = 'badge-warning';
            if (w.status === 'Struck Off') badgeClass = 'badge-danger';

            return `
                <tr class="${w.status === 'Struck Off' ? 'struck-off-row' : ''}">
                    <td><strong>${w.name}</strong></td>
                    <td>${w.subject}</td>
                    <td><span class="red-text font-semibold">${w.percentage}%</span></td>
                    <td><span class="badge ${badgeClass}">${w.status}</span></td>
                    <td><button class="btn btn-secondary btn-sm" onclick="showToast('Alert sent to student!')"><i class="fa-solid fa-bell"></i> Alert</button></td>
                </tr>
            `;
        }).join('');
    }

    renderTeacherSubjectChart();
}

function renderTeacherSubjectChart() {
    const canvas = document.getElementById('teacherSubjectAverageChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const teacherClasses = currentUser.classes || [];
    const teacherSubjects = currentUser.subjects || [];

    const subjectAvgs = teacherSubjects.map(sub => {
        const grades = DB.grades.filter(g =>
            teacherClasses.includes(g.classSection) && g.subject === sub
        );
        const avg = grades.length > 0
            ? Math.round(grades.reduce((sum, g) => sum + (g.marksObtained / g.maxMarks * 100), 0) / grades.length)
            : 0;
        return avg;
    });

    if (activeChart2) {
        activeChart2.destroy();
    }

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = isDark ? '#94a3b8' : '#64748b';

    activeChart2 = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: teacherSubjects,
            datasets: [{
                label: 'Class Average Grade (%)',
                data: subjectAvgs,
                backgroundColor: 'rgba(99, 102, 241, 0.65)',
                borderColor: '#6366f1',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    titleFont: { family: 'Outfit' },
                    bodyFont: { family: 'Outfit' }
                }
            },
            scales: {
                y: {
                    min: 0,
                    max: 100,
                    grid: { color: gridColor },
                    ticks: { color: textColor, font: { family: 'Outfit' } }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: textColor, font: { family: 'Outfit' } }
                }
            }
        }
    });
}

function loadAttendanceRegister() {
    const classVal = document.getElementById('teacher-select-class-attendance').value;
    const subjectVal = document.getElementById('teacher-select-subject-attendance').value;
    const dateVal = document.getElementById('teacher-select-date-attendance').value;

    if (!classVal || !subjectVal || !dateVal) return;

    const classStudents = DB.students.filter(s => s.classSection === classVal);
    const tbody = document.getElementById('attendance-register-table-body');

    document.getElementById('attendance-sheet-summary').textContent = `${classVal} • ${subjectVal} • Lecture Date: ${formatDate(dateVal)}`;
    document.getElementById('attendance-submit-section').style.display = 'flex';

    if (classStudents.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center">No students registered in class ${classVal}.</td></tr>`;
        document.getElementById('attendance-submit-section').style.display = 'none';
        return;
    }

    const existingRecords = DB.attendance.filter(r =>
        r.classSection === classVal && r.subject === subjectVal && r.date === dateVal
    );

    tbody.innerHTML = classStudents.map(student => {
        const attStats = calculateStudentAttendance(student.id);
        const subAtt = attStats.subjects[subjectVal] || { percentage: 0 };

        let activeStatus = 'Present';
        const matchingRecord = existingRecords.find(r => r.studentId === student.id);
        if (matchingRecord) {
            activeStatus = matchingRecord.status;
        } else if (student.enrollmentStatus === 'Struck Off') {
            activeStatus = 'Struck Off';
        }

        let badgeStyle = 'badge-active';
        if (student.enrollmentStatus === 'Struck Off') badgeStyle = 'badge-struck-off';
        else if (student.enrollmentStatus === 'Re-admitted') badgeStyle = 'badge-readmitted';

        const isStruck = student.enrollmentStatus === 'Struck Off';

        return `
            <tr data-student-id="${student.id}" data-roll="${student.rollNo}" data-name="${student.name}" class="${isStruck ? 'struck-off-row' : ''}">
                <td><strong>${student.rollNo}</strong></td>
                <td>${student.name}</td>
                <td><span class="badge ${badgeStyle}">${student.enrollmentStatus}</span></td>
                <td><span class="${subAtt.percentage < 70 ? 'red-text' : 'green-text'} font-semibold">${subAtt.percentage}%</span></td>
                <td>
                    <div class="switch-wrapper">
                        <button type="button" class="switch-btn switch-present ${activeStatus === 'Present' ? 'active' : ''}" 
                                onclick="toggleAttendanceRowSwitch(this, 'Present')">Present</button>
                        <button type="button" class="switch-btn switch-absent ${activeStatus === 'Absent' ? 'active' : ''}" 
                                onclick="toggleAttendanceRowSwitch(this, 'Absent')">Absent</button>
                        <button type="button" class="switch-btn switch-struck ${activeStatus === 'Struck Off' ? 'active' : ''}" 
                                onclick="toggleAttendanceRowSwitch(this, 'Struck Off')">Struck Off</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function toggleAttendanceRowSwitch(btn, status) {
    const wrapper = btn.closest('.switch-wrapper');
    const presentBtn = wrapper.querySelector('.switch-present');
    const absentBtn = wrapper.querySelector('.switch-absent');
    const struckBtn = wrapper.querySelector('.switch-struck');

    presentBtn.classList.toggle('active', status === 'Present');
    absentBtn.classList.toggle('active', status === 'Absent');
    struckBtn.classList.toggle('active', status === 'Struck Off');
}

function markAllAttendance(status) {
    const rows = document.querySelectorAll('#attendance-register-table-body tr');
    rows.forEach(row => {
        const presentBtn = row.querySelector('.switch-present');
        const absentBtn = row.querySelector('.switch-absent');
        const struckBtn = row.querySelector('.switch-struck');

        if (presentBtn && absentBtn && struckBtn) {
            presentBtn.classList.toggle('active', status === 'Present');
            absentBtn.classList.toggle('active', status === 'Absent');
            struckBtn.classList.toggle('active', status === 'Struck Off');
        }
    });
    showToast(`Marked all students as ${status}`);
}

function saveAttendance(e) {
    e.preventDefault();

    const classVal = document.getElementById('teacher-select-class-attendance').value;
    const subjectVal = document.getElementById('teacher-select-subject-attendance').value;
    const dateVal = document.getElementById('teacher-select-date-attendance').value;

    if (!classVal || !subjectVal || !dateVal) return;

    const rows = document.querySelectorAll('#attendance-register-table-body tr');

    DB.attendance = DB.attendance.filter(r =>
        !(r.classSection === classVal && r.subject === subjectVal && r.date === dateVal)
    );

    rows.forEach(row => {
        const studentId = row.getAttribute('data-student-id');
        const rollNo = row.getAttribute('data-roll');
        const studentName = row.getAttribute('data-name');

        let status = 'Present';
        if (row.querySelector('.switch-absent').classList.contains('active')) status = 'Absent';
        else if (row.querySelector('.switch-struck').classList.contains('active')) status = 'Struck Off';

        if (studentId) {
            DB.attendance.push({
                studentId,
                rollNo,
                studentName,
                classSection: classVal,
                subject: subjectVal,
                date: dateVal,
                status
            });
        }
    });

    saveDB();
    showToast('Attendance records saved successfully');
    DB.students.forEach(s => evaluateAttendanceAndDisciplineWarnings(s.id));
    loadAttendanceRegister();
}

function loadGradeBook() {
    const classVal = document.getElementById('teacher-select-class-grade').value;
    const subjectVal = document.getElementById('teacher-select-subject-grade').value;
    const examTypeVal = document.getElementById('teacher-select-exam-type').value;

    if (!classVal || !subjectVal || !examTypeVal) return;

    const classStudents = DB.students.filter(s => s.classSection === classVal);
    const tbody = document.getElementById('gradebook-table-body');

    document.getElementById('grade-sheet-summary').textContent = `${classVal} • ${subjectVal} • ${examTypeVal}`;
    document.getElementById('grade-submit-section').style.display = 'flex';

    if (classStudents.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center">No students registered in class ${classVal}.</td></tr>`;
        document.getElementById('grade-submit-section').style.display = 'none';
        return;
    }

    const existingRecords = DB.grades.filter(g =>
        g.classSection === classVal && g.subject === subjectVal && g.examType === examTypeVal
    );

    if (existingRecords.length > 0) {
        document.getElementById('teacher-exam-date').value = existingRecords[0].date;
        document.getElementById('teacher-max-marks').value = existingRecords[0].maxMarks;
    }

    const maxMarks = parseInt(document.getElementById('teacher-max-marks').value) || 100;

    tbody.innerHTML = classStudents.map(student => {
        const gradeRecord = existingRecords.find(g => g.studentId === student.id);
        const marks = gradeRecord ? gradeRecord.marksObtained : '';
        const feedback = gradeRecord ? gradeRecord.feedback : '';
        const pct = marks !== '' ? Math.round((marks / maxMarks) * 100) : 0;
        const isStruck = student.enrollmentStatus === 'Struck Off';

        return `
            <tr data-student-id="${student.id}" data-roll="${student.rollNo}" data-name="${student.name}" class="${isStruck ? 'struck-off-row' : ''}">
                <td><strong>${student.rollNo}</strong></td>
                <td>${student.name}</td>
                <td>
                    <input type="number" class="grade-input" value="${marks}" min="0" max="${maxMarks}" 
                           oninput="updateGradeRowPercent(this, ${maxMarks})" ${isStruck ? 'disabled' : ''} required>
                    <span class="max-mark-label">/ ${maxMarks}</span>
                </td>
                <td><strong class="row-percent-label">${pct}%</strong></td>
                <td>
                    <input type="text" class="notes-input" value="${feedback}" placeholder="Excellent, Needs improvement, etc." ${isStruck ? 'disabled' : ''}>
                </td>
            </tr>
        `;
    }).join('');
}

function updateMaxMarks(val) {
    const max = parseInt(val) || 100;
    const maxLabels = document.querySelectorAll('.max-mark-label');
    maxLabels.forEach(label => label.textContent = `/ ${max}`);

    const inputs = document.querySelectorAll('.grade-input');
    inputs.forEach(input => {
        input.max = max;
        updateGradeRowPercent(input, max);
    });
}

function updateGradeRowPercent(input, max) {
    const val = parseFloat(input.value) || 0;
    const row = input.closest('tr');
    const percentEl = row.querySelector('.row-percent-label');

    if (val > max) {
        input.value = max;
    }

    const finalVal = Math.min(max, Math.max(0, val));
    const percent = Math.round((finalVal / max) * 100);
    percentEl.textContent = `${percent}%`;
}

function saveGrades(e) {
    e.preventDefault();

    const classVal = document.getElementById('teacher-select-class-grade').value;
    const subjectVal = document.getElementById('teacher-select-subject-grade').value;
    const examTypeVal = document.getElementById('teacher-select-exam-type').value;
    const dateVal = document.getElementById('teacher-exam-date').value;
    const maxMarks = parseInt(document.getElementById('teacher-max-marks').value) || 100;

    if (!classVal || !subjectVal || !examTypeVal || !dateVal) {
        showToast('Please fill all examination details');
        return;
    }

    const rows = document.querySelectorAll('#gradebook-table-body tr');

    DB.grades = DB.grades.filter(g =>
        !(g.classSection === classVal && g.subject === subjectVal && g.examType === examTypeVal)
    );

    rows.forEach(row => {
        if (row.classList.contains('struck-off-row')) return;

        const studentId = row.getAttribute('data-student-id');
        const rollNo = row.getAttribute('data-roll');
        const studentName = row.getAttribute('data-name');

        const marksObtained = parseInt(row.querySelector('.grade-input').value) || 0;
        const feedback = row.querySelector('.notes-input').value.trim();

        if (studentId) {
            DB.grades.push({
                studentId,
                rollNo,
                studentName,
                classSection: classVal,
                subject: subjectVal,
                examType: examTypeVal,
                date: dateVal,
                marksObtained,
                maxMarks,
                feedback: feedback || 'Grade published.'
            });
        }
    });

    saveDB();
    showToast(`${examTypeVal} grades published successfully`);
    loadGradeBook();
}

function renderStudentRoster() {
    const classVal = document.getElementById('teacher-select-class-roster').value;
    if (!classVal) return;

    const classStudents = DB.students.filter(s => s.classSection === classVal);
    const tbody = document.getElementById('teacher-roster-table-body');

    if (classStudents.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center">No students registered in class ${classVal}.</td></tr>`;
        return;
    }

    tbody.innerHTML = classStudents.map(student => {
        const attStats = calculateStudentAttendance(student.id);
        const stuGrades = DB.grades.filter(g => g.studentId === student.id);
        const gradeAvg = stuGrades.length > 0
            ? Math.round(stuGrades.reduce((sum, g) => sum + (g.marksObtained / g.maxMarks * 100), 0) / stuGrades.length)
            : 0;

        let badgeStyle = 'badge-active';
        if (student.enrollmentStatus === 'Struck Off') badgeStyle = 'badge-struck-off';
        else if (student.enrollmentStatus === 'Re-admitted') badgeStyle = 'badge-readmitted';

        const dCount = DB.disciplinaryActions.filter(a => a.studentId === student.id).length;
        const dWarningText = dCount > 0
            ? `<span class="red-text font-semibold">${dCount} Actions Logged</span>`
            : '<span class="green-text">Excellent Conduct</span>';

        return `
            <tr class="${student.enrollmentStatus === 'Struck Off' ? 'struck-off-row' : ''}">
                <td><strong>${student.rollNo}</strong></td>
                <td>${student.name}</td>
                <td>${student.email}</td>
                <td><span class="${attStats.overall < 70 ? 'red-text' : 'green-text'} font-semibold">${attStats.overall}%</span></td>
                <td><strong>${gradeAvg}%</strong></td>
                <td><span class="badge ${badgeStyle}">${student.enrollmentStatus}</span></td>
                <td>${dWarningText}</td>
            </tr>
        `;
    }).join('');
}


// ==========================================
// ADMINISTRATOR LOGIC & VIEWS
// ==========================================

function loadAdminDashboard() {
    document.getElementById('admin-stat-subjects').textContent = DB.subjects.length;
    document.getElementById('admin-stat-teachers').textContent = DB.teachers.length;
    document.getElementById('admin-stat-students').textContent = DB.students.length;
    const classesStat = document.getElementById('admin-stat-classes');
    if (classesStat) {
        classesStat.textContent = DB.classes.length;
    }
}

// 1. TEACHER MANAGEMENT
function loadAdminTeachers() {
    const subBoxesContainer = document.getElementById('admin-teacher-subject-checkboxes');
    subBoxesContainer.innerHTML = DB.subjects.map(s => `
        <label class="checkbox-label">
            <input type="checkbox" name="admin-teacher-subject-check" value="${s}"> ${s}
        </label>
    `).join('');

    const classBoxesContainer = document.getElementById('admin-teacher-class-checkboxes');
    classBoxesContainer.innerHTML = DB.classes.map(c => `
        <label class="checkbox-label">
            <input type="checkbox" name="admin-teacher-class-check" value="${c}"> ${c}
        </label>
    `).join('');

    renderAdminTeachersTable();
}

function renderAdminTeachersTable() {
    const tbody = document.getElementById('admin-teachers-table-body');
    if (DB.teachers.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center">No faculty registered.</td></tr>`;
        return;
    }

    tbody.innerHTML = DB.teachers.map(t => {
        const subs = t.subjects.join(', ') || 'None';
        const clses = t.classes.join(', ') || 'None';
        return `
            <tr>
                <td><strong>${t.name}</strong></td>
                <td>${t.username}</td>
                <td>${t.email}</td>
                <td>
                    <div style="font-size:0.8rem; color: var(--text-muted);">
                        <strong>Subs:</strong> ${subs}<br>
                        <strong>Classes:</strong> ${clses}
                    </div>
                </td>
                <td>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn-secondary-sm" onclick="adminEditTeacherClick('${t.id}')">
                            <i class="fa-solid fa-pen-to-square"></i> Edit
                        </button>
                        <button class="btn-danger-sm" onclick="adminDeleteTeacher('${t.id}')">
                            <i class="fa-solid fa-trash-can"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function adminEditTeacherClick(id) {
    const teacher = DB.teachers.find(t => t.id === id);
    if (!teacher) return;

    editingTeacherId = id;

    document.getElementById('teacher-name-input').value = teacher.name;
    document.getElementById('teacher-user-input').value = teacher.username;
    document.getElementById('teacher-email-input').value = teacher.email;
    document.getElementById('teacher-password-input').value = teacher.password;

    const subChecks = document.querySelectorAll('input[name="admin-teacher-subject-check"]');
    subChecks.forEach(cb => {
        cb.checked = teacher.subjects.includes(cb.value);
    });

    const classChecks = document.querySelectorAll('input[name="admin-teacher-class-check"]');
    classChecks.forEach(cb => {
        cb.checked = teacher.classes.includes(cb.value);
    });

    document.getElementById('admin-teacher-form-title').textContent = 'Edit Faculty Member';
    document.getElementById('admin-teacher-submit-btn').innerHTML = '<i class="fa-solid fa-user-check"></i> Update Faculty Member';
    document.getElementById('admin-teacher-cancel-btn').classList.remove('hidden');

    document.getElementById('admin-teacher-form-title').scrollIntoView({ behavior: 'smooth' });
}

function cancelTeacherEdit() {
    editingTeacherId = null;
    document.getElementById('admin-add-teacher-form').reset();

    const subChecks = document.querySelectorAll('input[name="admin-teacher-subject-check"]');
    subChecks.forEach(cb => cb.checked = false);
    const classChecks = document.querySelectorAll('input[name="admin-teacher-class-check"]');
    classChecks.forEach(cb => cb.checked = false);

    document.getElementById('admin-teacher-form-title').textContent = 'Register Faculty Member';
    document.getElementById('admin-teacher-submit-btn').innerHTML = '<i class="fa-solid fa-user-plus"></i> Save Faculty Member';
    document.getElementById('admin-teacher-cancel-btn').classList.add('hidden');
}

function adminAddTeacher(e) {
    e.preventDefault();

    const name = document.getElementById('teacher-name-input').value.trim();
    const username = document.getElementById('teacher-user-input').value.trim().toLowerCase();
    const email = document.getElementById('teacher-email-input').value.trim();
    const password = document.getElementById('teacher-password-input').value;

    const subChecks = document.querySelectorAll('input[name="admin-teacher-subject-check"]:checked');
    const subjects = Array.from(subChecks).map(c => c.value);

    const classChecks = document.querySelectorAll('input[name="admin-teacher-class-check"]:checked');
    const classes = Array.from(classChecks).map(c => c.value);

    if (editingTeacherId) {
        if (DB.teachers.some(t => t.id !== editingTeacherId && (t.username === username || t.email === email))) {
            showToast('Username or email already exists for another teacher!');
            return;
        }

        const index = DB.teachers.findIndex(t => t.id === editingTeacherId);
        if (index !== -1) {
            DB.teachers[index] = {
                ...DB.teachers[index],
                name,
                username,
                email,
                password,
                subjects,
                classes
            };
            showToast(`Updated teacher: ${name}`);
        }

        editingTeacherId = null;
        document.getElementById('admin-teacher-form-title').textContent = 'Register Faculty Member';
        document.getElementById('admin-teacher-submit-btn').innerHTML = '<i class="fa-solid fa-user-plus"></i> Save Faculty Member';
        document.getElementById('admin-teacher-cancel-btn').classList.add('hidden');
    } else {
        if (DB.teachers.some(t => t.username === username || t.email === email)) {
            showToast('Username or email already exists for another teacher!');
            return;
        }

        const newId = 't_' + Date.now();
        DB.teachers.push({ id: newId, name, username, email, password, subjects, classes });
        showToast(`Registered teacher: ${name}`);
    }

    saveDB();
    document.getElementById('admin-add-teacher-form').reset();
    loadAdminTeachers();

}

function adminDeleteTeacher(id) {
    const teacher = DB.teachers.find(t => t.id === id);
    if (!teacher) return;

    if (confirm(`Are you sure you want to delete ${teacher.name}?`)) {
        DB.teachers = DB.teachers.filter(t => t.id !== id);
        saveDB();
        showToast('Teacher account deleted');
        renderAdminTeachersTable();

    }
}

// 2. STUDENT MANAGEMENT
function loadAdminStudents() {
    const classSelect = document.getElementById('student-class-select');
    classSelect.innerHTML = DB.classes.map(c => `<option value="${c}">${c}</option>`).join('');

    renderAdminStudentsTable();
}

function renderAdminStudentsTable() {
    const tbody = document.getElementById('admin-students-table-body');
    if (DB.students.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center">No students enrolled.</td></tr>`;
        return;
    }

    tbody.innerHTML = DB.students.map(s => {
        let badgeStyle = 'badge-active';
        if (s.enrollmentStatus === 'Struck Off') badgeStyle = 'badge-struck-off';
        else if (s.enrollmentStatus === 'Re-admitted') badgeStyle = 'badge-readmitted';

        let actionBtn = '';
        if (s.enrollmentStatus === 'Struck Off') {
            actionBtn = `
                <button class="btn btn-secondary btn-sm" onclick="adminReAdmitStudent('${s.id}')" style="margin-right: 8px;">
                    <i class="fa-solid fa-user-check"></i> Re-Admit
                </button>
            `;
        }

        return `
            <tr class="${s.enrollmentStatus === 'Struck Off' ? 'struck-off-row' : ''}">
                <td><strong>${s.rollNo}</strong></td>
                <td><strong>${s.name}</strong></td>
                <td>${s.classSection}</td>
                <td><span class="badge ${badgeStyle}">${s.enrollmentStatus}</span></td>
                <td>
                    <div style="display:flex; justify-content:flex-end; gap: 8px;">
                        ${actionBtn}
                        <button class="btn-secondary-sm" onclick="adminEditStudentClick('${s.id}')">
                            <i class="fa-solid fa-pen-to-square"></i> Edit
                        </button>
                        <button class="btn-danger-sm" onclick="adminDeleteStudent('${s.id}')">
                            <i class="fa-solid fa-trash-can"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function adminEditStudentClick(id) {
    const student = DB.students.find(s => s.id === id);
    if (!student) return;

    editingStudentId = id;

    document.getElementById('student-name-input').value = student.name;
    document.getElementById('student-user-input').value = student.username;
    document.getElementById('student-email-input').value = student.email;
    document.getElementById('student-password-input').value = student.password;
    document.getElementById('student-roll-input').value = student.rollNo;
    document.getElementById('student-class-select').value = student.classSection;

    document.getElementById('admin-student-form-title').textContent = 'Edit Student Details';
    document.getElementById('admin-student-submit-btn').innerHTML = '<i class="fa-solid fa-user-check"></i> Update Student';
    document.getElementById('admin-student-cancel-btn').classList.remove('hidden');

    document.getElementById('admin-student-form-title').scrollIntoView({ behavior: 'smooth' });
}

function cancelStudentEdit() {
    editingStudentId = null;
    document.getElementById('admin-add-student-form').reset();

    document.getElementById('admin-student-form-title').textContent = 'Enroll Student';
    document.getElementById('admin-student-submit-btn').innerHTML = '<i class="fa-solid fa-user-plus"></i> Enroll Student';
    document.getElementById('admin-student-cancel-btn').classList.add('hidden');
}

function adminAddStudent(e) {
    e.preventDefault();

    const name = document.getElementById('student-name-input').value.trim();
    const username = document.getElementById('student-user-input').value.trim().toLowerCase();
    const email = document.getElementById('student-email-input').value.trim();
    const password = document.getElementById('student-password-input').value;
    const rollNo = document.getElementById('student-roll-input').value.trim();
    const classSection = document.getElementById('student-class-select').value;

    if (editingStudentId) {
        if (DB.students.some(s => s.id !== editingStudentId && (s.username === username || s.email === email))) {
            showToast('Username or email already exists for another student!');
            return;
        }
        if (DB.students.some(s => s.id !== editingStudentId && s.rollNo === rollNo && s.classSection === classSection)) {
            showToast(`Roll number ${rollNo} already taken in class ${classSection}!`);
            return;
        }

        const index = DB.students.findIndex(s => s.id === editingStudentId);
        if (index !== -1) {
            DB.students[index] = {
                ...DB.students[index],
                rollNo,
                name,
                username,
                email,
                password,
                classSection
            };

            // Cascade updates to keep student details consistent across all logs
            DB.attendance.forEach(r => {
                if (r.studentId === editingStudentId) {
                    r.rollNo = rollNo;
                    r.studentName = name;
                    r.classSection = classSection;
                }
            });
            DB.grades.forEach(g => {
                if (g.studentId === editingStudentId) {
                    g.rollNo = rollNo;
                    g.studentName = name;
                    g.classSection = classSection;
                }
            });
            DB.disciplinaryActions.forEach(a => {
                if (a.studentId === editingStudentId) {
                    a.rollNo = rollNo;
                    a.studentName = name;
                    a.classSection = classSection;
                }
            });

            showToast(`Updated student: ${name}`);
        }

        editingStudentId = null;
        document.getElementById('admin-student-form-title').textContent = 'Enroll Student';
        document.getElementById('admin-student-submit-btn').innerHTML = '<i class="fa-solid fa-user-plus"></i> Enroll Student';
        document.getElementById('admin-student-cancel-btn').classList.add('hidden');
    } else {
        if (DB.students.some(s => s.username === username || s.email === email)) {
            showToast('Username or email already exists for another student!');
            return;
        }
        if (DB.students.some(s => s.rollNo === rollNo && s.classSection === classSection)) {
            showToast(`Roll number ${rollNo} already taken in class ${classSection}!`);
            return;
        }

        const newId = 's_' + Date.now();
        DB.students.push({ id: newId, rollNo, name, username, email, password, classSection, enrollmentStatus: 'Active', reAdmitDate: null });
        showToast(`Enrolled student: ${name}`);
    }

    saveDB();
    document.getElementById('admin-add-student-form').reset();
    loadAdminStudents();

}

function adminDeleteStudent(id) {
    const student = DB.students.find(s => s.id === id);
    if (!student) return;

    if (confirm(`Are you sure you want to delete student ${student.name}?\n\nWARNING: This will clear all their attendance logs and grades!`)) {
        DB.students = DB.students.filter(s => s.id !== id);
        DB.attendance = DB.attendance.filter(r => r.studentId !== id);
        DB.grades = DB.grades.filter(g => g.studentId !== id);
        DB.disciplinaryActions = DB.disciplinaryActions.filter(a => a.studentId !== id);

        saveDB();
        showToast('Student deleted (cleared records)');
        renderAdminStudentsTable();

    }
}

function adminReAdmitStudent(id) {
    const student = DB.students.find(s => s.id === id);
    if (!student) return;

    student.enrollmentStatus = 'Re-admitted';
    student.reAdmitDate = new Date().toISOString().split('T')[0];

    // Clear old automated attendance warnings to let student start fresh
    DB.disciplinaryActions = DB.disciplinaryActions.filter(a => !(a.studentId === id && a.details.includes("Attendance Warning")));

    DB.disciplinaryActions.push({
        id: 'ds_' + Date.now(),
        studentId: student.id,
        rollNo: student.rollNo,
        studentName: student.name,
        classSection: student.classSection,
        actionType: 'Re-enrollment',
        date: student.reAdmitDate,
        details: 'Student re-admitted after suspension. Attendance reset to today.',
        loggedBy: 'Administrator'
    });

    saveDB();
    showToast(`Re-admitted student: ${student.name}`);
    evaluateAttendanceAndDisciplineWarnings(id);
    renderAdminStudentsTable();
    renderQuickAccessCredentials();

    // 3. SUBJECT MANAGEMENT
    function loadAdminSubjects() {
        renderAdminSubjectsTable();
    }

    function renderAdminSubjectsTable() {
        const tbody = document.getElementById('admin-subjects-table-body');
        if (DB.subjects.length === 0) {
            tbody.innerHTML = `<tr><td colspan="3" class="text-center">No subjects registered.</td></tr>`;
            return;
        }

        tbody.innerHTML = DB.subjects.map(sub => `
        <tr>
            <td><strong>${sub}</strong></td>
            <td>Compulsory Core Standard</td>
            <td>
                <button class="btn-danger-sm" onclick="adminDeleteSubject('${sub}')">
                    <i class="fa-solid fa-trash-can"></i> Delete
                </button>
            </td>
        </tr>
    `).join('');
    }

    function adminAddSubject(e) {
        e.preventDefault();
        const name = document.getElementById('subject-name-input').value.trim();

        if (DB.subjects.some(s => s.toLowerCase() === name.toLowerCase())) {
            showToast('Subject already exists!');
            return;
        }

        DB.subjects.push(name);
        saveDB();
        showToast(`Created Subject: ${name}`);

        document.getElementById('admin-add-subject-form').reset();
        loadAdminSubjects();
    }

    function adminDeleteSubject(name) {
        if (confirm(`Are you sure you want to delete the subject "${name}"?\n\nWARNING: This will remove this subject from all teachers' rosters and delete all attendance/grades associated with this subject!`)) {
            DB.subjects = DB.subjects.filter(s => s !== name);

            DB.teachers.forEach(t => {
                if (t.subjects) {
                    t.subjects = t.subjects.filter(s => s !== name);
                }
            });

            DB.attendance = DB.attendance.filter(r => r.subject !== name);
            DB.grades = DB.grades.filter(g => g.subject !== name);

            saveDB();
            showToast(`Deleted subject: ${name}`);
            renderAdminSubjectsTable();
        }
    }

    // 5. CLASS MANAGEMENT
    function loadAdminClasses() {
        renderAdminClassesTable();
    }

    function renderAdminClassesTable() {
        const tbody = document.getElementById('admin-classes-table-body');
        if (DB.classes.length === 0) {
            tbody.innerHTML = `<tr><td colspan="3" class="text-center">No class sections registered.</td></tr>`;
            return;
        }

        tbody.innerHTML = DB.classes.map(className => {
            const studentCount = DB.students.filter(s => s.classSection === className).length;
            return `
            <tr>
                <td><strong>${className}</strong></td>
                <td><span class="badge badge-primary">${studentCount} Students</span></td>
                <td>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn-secondary-sm" onclick="adminEditClassClick('${className}')">
                            <i class="fa-solid fa-pen-to-square"></i> Edit
                        </button>
                        <button class="btn-danger-sm" onclick="adminDeleteClass('${className}')">
                            <i class="fa-solid fa-trash-can"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
        }).join('');
    }

    function adminAddClass(e) {
        e.preventDefault();
        const name = document.getElementById('class-name-input').value.trim();

        if (!name) return;

        if (editingClassOldName) {
            if (name.toLowerCase() !== editingClassOldName.toLowerCase() && DB.classes.some(c => c.toLowerCase() === name.toLowerCase())) {
                showToast('Class already exists!');
                return;
            }

            const index = DB.classes.indexOf(editingClassOldName);
            if (index !== -1) {
                DB.classes[index] = name;

                // Cascade updates to keep database integral
                DB.students.forEach(s => {
                    if (s.classSection === editingClassOldName) s.classSection = name;
                });
                DB.teachers.forEach(t => {
                    if (t.classes) {
                        t.classes = t.classes.map(c => c === editingClassOldName ? name : c);
                    }
                });
                DB.attendance.forEach(r => {
                    if (r.classSection === editingClassOldName) r.classSection = name;
                });
                DB.grades.forEach(g => {
                    if (g.classSection === editingClassOldName) g.classSection = name;
                });
                DB.disciplinaryActions.forEach(a => {
                    if (a.classSection === editingClassOldName) a.classSection = name;
                });

                showToast(`Updated class: ${editingClassOldName} to ${name}`);
            }

            editingClassOldName = null;
            document.getElementById('admin-class-form-title').textContent = 'Add New Class';
            document.getElementById('admin-class-submit-btn').innerHTML = '<i class="fa-solid fa-circle-plus"></i> Create Class';
            document.getElementById('admin-class-cancel-btn').classList.add('hidden');
        } else {
            if (DB.classes.some(c => c.toLowerCase() === name.toLowerCase())) {
                showToast('Class already exists!');
                return;
            }

            DB.classes.push(name);
            showToast(`Created Class: ${name}`);
        }

        saveDB();
        document.getElementById('admin-add-class-form').reset();
        loadAdminClasses();
    }

    function adminEditClassClick(className) {
        editingClassOldName = className;
        document.getElementById('class-name-input').value = className;

        document.getElementById('admin-class-form-title').textContent = 'Edit Class Section';
        document.getElementById('admin-class-submit-btn').innerHTML = '<i class="fa-solid fa-circle-check"></i> Update Class';
        document.getElementById('admin-class-cancel-btn').classList.remove('hidden');
    }

    function cancelClassEdit() {
        editingClassOldName = null;
        document.getElementById('admin-add-class-form').reset();
        document.getElementById('admin-class-form-title').textContent = 'Add New Class';
        document.getElementById('admin-class-submit-btn').innerHTML = '<i class="fa-solid fa-circle-plus"></i> Create Class';
        document.getElementById('admin-class-cancel-btn').classList.add('hidden');
    }

    function adminDeleteClass(className) {
        if (confirm(`Are you sure you want to delete the class "${className}"?\n\nWARNING: This will delete ALL students enrolled in this class and their academic registers (attendance, grades, and discipline history) from the portal!`)) {
            DB.classes = DB.classes.filter(c => c !== className);

            DB.students = DB.students.filter(s => s.classSection !== className);
            DB.attendance = DB.attendance.filter(r => r.classSection !== className);
            DB.grades = DB.grades.filter(g => g.classSection !== className);
            DB.disciplinaryActions = DB.disciplinaryActions.filter(a => a.classSection !== className);

            DB.teachers.forEach(t => {
                if (t.classes) {
                    t.classes = t.classes.filter(c => c !== className);
                }
            });

            saveDB();
            showToast(`Class "${className}" deleted along with associated student data.`);
            loadAdminClasses();
        }
    }

    // 4. DISCIPLINARY LOG & QUERY ENGINE (ADMIN)
    function loadAdminDisciplinary() {
        const select = document.getElementById('disciplinary-student-select');
        select.innerHTML = DB.students.map(s =>
            `<option value="${s.id}">${s.name} (Roll ${s.rollNo} • ${s.classSection})</option>`
        ).join('');

        renderDisciplinaryTable();
    }

    function renderDisciplinaryTable(filteredList = null) {
        const list = filteredList || DB.disciplinaryActions;
        const tbody = document.getElementById('admin-disciplinary-table-body');

        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center">No disciplinary records found.</td></tr>`;
            return;
        }

        tbody.innerHTML = list.map(a => `
        <tr>
            <td>${a.rollNo}</td>
            <td><strong>${a.studentName}</strong></td>
            <td><span class="badge badge-danger">${a.actionType}</span></td>
            <td>${formatDate(a.date)}</td>
            <td style="font-size: 0.85rem; color: var(--text-muted); max-width: 300px; overflow-wrap: break-word;">${a.details}</td>
            <td>
                <button class="btn-danger-sm" onclick="adminDeleteDisciplinaryAction('${a.id}')">
                    <i class="fa-solid fa-trash-can"></i> Remove
                </button>
            </td>
        </tr>
    `).join('');
    }

    function filterDisciplinaryTable(query) {
        const cleanQuery = query.toLowerCase().trim();
        if (!cleanQuery) {
            renderDisciplinaryTable();
            return;
        }

        const filtered = DB.disciplinaryActions.filter(a =>
            a.studentName.toLowerCase().includes(cleanQuery) ||
            a.rollNo.includes(cleanQuery) ||
            a.actionType.toLowerCase().includes(cleanQuery)
        );

        renderDisciplinaryTable(filtered);
    }

    function adminAddDisciplinaryAction(e) {
        e.preventDefault();

        const studentId = document.getElementById('disciplinary-student-select').value;
        const actionType = document.getElementById('disciplinary-action-type').value;
        const date = document.getElementById('disciplinary-date').value;
        const details = document.getElementById('disciplinary-details').value.trim();

        const student = DB.students.find(s => s.id === studentId);
        if (!student) return;

        const newAction = {
            id: 'ds_' + Date.now(),
            studentId,
            rollNo: student.rollNo,
            studentName: student.name,
            classSection: student.classSection,
            actionType,
            date,
            details,
            loggedBy: 'Administrator'
        };

        DB.disciplinaryActions.push(newAction);

        if (actionType === 'Suspension') {
            student.enrollmentStatus = 'Struck Off';
        }

        saveDB();
        showToast(`Disciplinary action logged for ${student.name}`);
        evaluateAttendanceAndDisciplineWarnings(studentId);

        document.getElementById('admin-disciplinary-form').reset();
        document.getElementById('disciplinary-date').valueAsDate = new Date();
        loadAdminDisciplinary();
    }

    function adminDeleteDisciplinaryAction(id) {
        if (confirm('Are you sure you want to remove this disciplinary record?')) {
            DB.disciplinaryActions = DB.disciplinaryActions.filter(a => a.id !== id);
            saveDB();
            showToast('Conduct record removed');
            document.getElementById('disciplinary-query-input').value = '';
            renderDisciplinaryTable();
        }
    }

    // ==========================================
    // TEACHER DISCIPLINARY LOGIC
    // ==========================================
    function loadTeacherDisciplinary() {
        const tClasses = currentUser.classes || [];
        const scopedStudents = DB.students.filter(s => tClasses.includes(s.classSection));

        const select = document.getElementById('teacher-disciplinary-student-select');
        select.innerHTML = scopedStudents.map(s =>
            `<option value="${s.id}">${s.name} (Roll ${s.rollNo} • ${s.classSection})</option>`
        ).join('');

        renderTeacherDisciplinaryTable();
    }

    function renderTeacherDisciplinaryTable() {
        const tClasses = currentUser.classes || [];
        const scopedActions = DB.disciplinaryActions.filter(a => tClasses.includes(a.classSection));
        const tbody = document.getElementById('teacher-disciplinary-table-body');

        if (scopedActions.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center">No disciplinary records found for your classes.</td></tr>`;
            return;
        }

        tbody.innerHTML = scopedActions.map(a => {
            const canDelete = a.loggedBy === currentUser.name;
            const actionBtn = canDelete
                ? `<button class="btn-danger-sm" onclick="teacherDeleteDisciplinaryAction('${a.id}')"><i class="fa-solid fa-trash-can"></i> Remove</button>`
                : `<span class="text-muted" style="font-size:0.75rem;"><i class="fa-solid fa-lock"></i> Locked</span>`;

            return `
            <tr>
                <td>${a.rollNo}</td>
                <td><strong>${a.studentName}</strong></td>
                <td><span class="badge badge-danger">${a.actionType}</span></td>
                <td>${formatDate(a.date)}</td>
                <td style="font-size: 0.85rem; color: var(--text-muted); max-width: 250px; overflow-wrap: break-word;">${a.details}</td>
                <td><strong>${a.loggedBy}</strong></td>
                <td>${actionBtn}</td>
            </tr>
        `;
        }).join('');
    }

    function teacherAddDisciplinaryAction(e) {
        e.preventDefault();

        const studentId = document.getElementById('teacher-disciplinary-student-select').value;
        const actionType = document.getElementById('teacher-disciplinary-action-type').value;
        const date = document.getElementById('teacher-disciplinary-date').value;
        const details = document.getElementById('teacher-disciplinary-details').value.trim();

        const student = DB.students.find(s => s.id === studentId);
        if (!student) return;

        const newAction = {
            id: 'ds_' + Date.now(),
            studentId,
            rollNo: student.rollNo,
            studentName: student.name,
            classSection: student.classSection,
            actionType,
            date,
            details,
            loggedBy: currentUser.name
        };

        DB.disciplinaryActions.push(newAction);

        if (actionType === 'Suspension') {
            student.enrollmentStatus = 'Struck Off';
        }

        saveDB();
        showToast(`Logged conduct action for ${student.name}`);
        evaluateAttendanceAndDisciplineWarnings(studentId);

        document.getElementById('teacher-disciplinary-form').reset();
        document.getElementById('teacher-disciplinary-date').valueAsDate = new Date();
        loadTeacherDisciplinary();
    }

    function teacherDeleteDisciplinaryAction(id) {
        const action = DB.disciplinaryActions.find(a => a.id === id);
        if (!action) return;

        if (action.loggedBy !== currentUser.name) {
            showToast('Unauthorized: You can only remove actions logged by yourself!');
            return;
        }

        if (confirm('Are you sure you want to remove this conduct log?')) {
            DB.disciplinaryActions = DB.disciplinaryActions.filter(a => a.id !== id);
            saveDB();
            showToast('Conduct log removed successfully');
            renderTeacherDisciplinaryTable();
        }
    }


    // ==========================================
    // SYSTEM UTILITIES (THEME, TOAST, FORMATTING)
    // ==========================================

    function toggleTheme() {
        const html = document.documentElement;
        const currentTheme = html.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

        html.setAttribute('data-theme', newTheme);

        const themeIcon = document.getElementById('theme-icon');
        const mobileThemeIcon = document.getElementById('mobile-theme-icon');
        const themeText = document.getElementById('theme-text');

        if (newTheme === 'dark') {
            themeIcon.className = 'fa-solid fa-moon';
            mobileThemeIcon.className = 'fa-solid fa-moon';
            themeText.textContent = 'Dark Mode';
        } else {
            themeIcon.className = 'fa-solid fa-sun';
            mobileThemeIcon.className = 'fa-solid fa-sun';
            themeText.textContent = 'Light Mode';
        }

        if (currentUser) {
            if (currentUser.role === 'student' && activeChart1) {
                renderStudentTrendChart();
            } else if (currentUser.role === 'teacher' && activeChart2) {
                renderTeacherSubjectChart();
            }
        }

        showToast(`Switched to ${newTheme === 'dark' ? 'Dark' : 'Light'} Mode`);
    }

    function showToast(msg) {
        const toast = document.getElementById('toast');
        const msgEl = document.getElementById('toast-message');
        if (!toast || !msgEl) return;

        msgEl.textContent = msg;
        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // Formatting helpers
    function formatDate(dateStr) {
        if (!dateStr) return '';
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateStr).toLocaleDateString('en-US', options);
    }

    // ==========================================
    // AUTO WARNING & STRUCK-OFF ESCALATION
    // ==========================================
    function evaluateAttendanceAndDisciplineWarnings(studentId) {
        const student = DB.students.find(s => s.id === studentId);
        if (!student || student.enrollmentStatus === 'Struck Off') return;

        // 1. Calculate overall attendance percentage
        const attStats = calculateStudentAttendance(studentId);
        const overallPercent = attStats.overall;

        // Fetch the student's attendance records to count total lectures
        let records = DB.attendance.filter(r => r.studentId === studentId);
        if (student.reAdmitDate) {
            records = records.filter(r => new Date(r.date) >= new Date(student.reAdmitDate));
        }
        const lectureCount = records.length;

        // Only issue attendance warnings if the student has had at least 5 lectures
        if (lectureCount >= 5) {
            // Warning 4: below 60% (Struck Off)
            if (overallPercent < 60) {
                const hasWarning = DB.disciplinaryActions.some(a => a.studentId === studentId && a.details.includes("4th Attendance Warning"));
                if (!hasWarning) {
                    student.enrollmentStatus = 'Struck Off';
                    DB.disciplinaryActions.push({
                        id: 'auto_att_w4_' + Date.now(),
                        studentId: student.id,
                        rollNo: student.rollNo,
                        studentName: student.name,
                        classSection: student.classSection,
                        actionType: 'Suspension',
                        date: new Date().toISOString().split('T')[0],
                        details: `4th Attendance Warning: Overall attendance below 60% (${overallPercent}%). Automatically Struck Off.`,
                        loggedBy: 'System Engine'
                    });
                }
            }
            // Warning 3: below 65%
            else if (overallPercent < 65) {
                const hasWarning = DB.disciplinaryActions.some(a => a.studentId === studentId && a.details.includes("3rd Attendance Warning"));
                if (!hasWarning) {
                    DB.disciplinaryActions.push({
                        id: 'auto_att_w3_' + Date.now(),
                        studentId: student.id,
                        rollNo: student.rollNo,
                        studentName: student.name,
                        classSection: student.classSection,
                        actionType: 'Warning',
                        date: new Date().toISOString().split('T')[0],
                        details: `3rd Attendance Warning: Overall attendance fell below 65% (${overallPercent}%).`,
                        loggedBy: 'System Engine'
                    });
                }
            }
            // Warning 2: below 70%
            else if (overallPercent < 70) {
                const hasWarning = DB.disciplinaryActions.some(a => a.studentId === studentId && a.details.includes("2nd Attendance Warning"));
                if (!hasWarning) {
                    DB.disciplinaryActions.push({
                        id: 'auto_att_w2_' + Date.now(),
                        studentId: student.id,
                        rollNo: student.rollNo,
                        studentName: student.name,
                        classSection: student.classSection,
                        actionType: 'Warning',
                        date: new Date().toISOString().split('T')[0],
                        details: `2nd Attendance Warning: Overall attendance fell below 70% (${overallPercent}%).`,
                        loggedBy: 'System Engine'
                    });
                }
            }
            // Warning 1: below 75%
            else if (overallPercent < 75) {
                const hasWarning = DB.disciplinaryActions.some(a => a.studentId === studentId && a.details.includes("1st Attendance Warning"));
                if (!hasWarning) {
                    DB.disciplinaryActions.push({
                        id: 'auto_att_w1_' + Date.now(),
                        studentId: student.id,
                        rollNo: student.rollNo,
                        studentName: student.name,
                        classSection: student.classSection,
                        actionType: 'Warning',
                        date: new Date().toISOString().split('T')[0],
                        details: `1st Attendance Warning: Overall attendance fell below 75% (${overallPercent}%).`,
                        loggedBy: 'System Engine'
                    });
                }
            }
        }

        // 2. Disciplinary Actions Check: Auto Struck Off on 4th Violation
        const conductViolations = DB.disciplinaryActions.filter(a =>
            a.studentId === studentId &&
            a.actionType !== 'Suspension' &&
            a.actionType !== 'Re-enrollment' &&
            !a.details.includes("Attendance Warning")
        );

        if (conductViolations.length >= 4) {
            student.enrollmentStatus = 'Struck Off';
            const hasSuspension = DB.disciplinaryActions.some(a => a.studentId === studentId && a.details.includes("accumulated 4 disciplinary violations"));
            if (!hasSuspension) {
                DB.disciplinaryActions.push({
                    id: 'auto_disc_struck_' + Date.now(),
                    studentId: student.id,
                    rollNo: student.rollNo,
                    studentName: student.name,
                    classSection: student.classSection,
                    actionType: 'Suspension',
                    date: new Date().toISOString().split('T')[0],
                    details: `Struck Off the Rolls automatically: student accumulated 4 disciplinary violations.`,
                    loggedBy: 'System Engine'
                });
            }
        }

        saveDB();
    }

    // ==========================================
    // REPORTS GENERATOR LOGIC
    // ==========================================
    function loadReports() {
        // Populate dropdown filters based on classes and subjects
        const attClass = document.getElementById('report-att-class');
        const attSubject = document.getElementById('report-att-subject');
        const examClass = document.getElementById('report-exam-class');
        const examSubject = document.getElementById('report-exam-subject');

        let scopedClasses = DB.classes;
        let scopedSubjects = DB.subjects;

        if (currentUser.role === 'teacher') {
            scopedClasses = currentUser.classes || [];
            scopedSubjects = currentUser.subjects || [];
        }

        attClass.innerHTML = scopedClasses.map(c => `<option value="${c}">${c}</option>`).join('');
        attSubject.innerHTML = scopedSubjects.map(s => `<option value="${s}">${s}</option>`).join('');
        examClass.innerHTML = scopedClasses.map(c => `<option value="${c}">${c}</option>`).join('');
        examSubject.innerHTML = `<option value="all">All Subjects Average</option>` + scopedSubjects.map(s => `<option value="${s}">${s}</option>`).join('');

        switchReportTab(activeReportTab);
    }

    function switchReportTab(tab) {
        activeReportTab = tab;
        document.getElementById('tab-report-attendance').classList.toggle('active', tab === 'attendance');
        document.getElementById('tab-report-exams').classList.toggle('active', tab === 'exams');

        document.getElementById('report-sec-attendance').classList.toggle('hidden', tab !== 'attendance');
        document.getElementById('report-sec-exams').classList.toggle('hidden', tab !== 'exams');

        if (tab === 'attendance') {
            runAttendanceReport();
        } else {
            runExamMasterReport();
        }
    }

    function runAttendanceReport() {
        const className = document.getElementById('report-att-class').value;
        const subjectName = document.getElementById('report-att-subject').value;
        const timeframe = document.getElementById('report-att-time').value;

        if (!className || !subjectName) return;

        const classStudents = DB.students.filter(s => s.classSection === className);
        const tbody = document.getElementById('report-attendance-table-body');

        if (classStudents.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center">No students enrolled in class ${className}.</td></tr>`;
            document.getElementById('report-att-average-badge').textContent = `Class Average: 0%`;
            return;
        }

        // Filter attendance records by dates
        let boundaryStr = '';
        if (timeframe === 'weekly') {
            const boundaryDate = new Date();
            boundaryDate.setDate(boundaryDate.getDate() - 7);
            boundaryStr = boundaryDate.toISOString().split('T')[0];
        } else if (timeframe === 'monthly') {
            const boundaryDate = new Date();
            boundaryDate.setDate(boundaryDate.getDate() - 30);
            boundaryStr = boundaryDate.toISOString().split('T')[0];
        }

        let totalClassPercentageSum = 0;
        let studentCountWithAttendance = 0;

        const studentRows = classStudents.map(student => {
            let studentRecords = DB.attendance.filter(r => r.studentId === student.id && r.subject === subjectName);
            if (student.reAdmitDate) {
                studentRecords = studentRecords.filter(r => new Date(r.date) >= new Date(student.reAdmitDate));
            }
            if (boundaryStr) {
                studentRecords = studentRecords.filter(r => r.date >= boundaryStr);
            }

            const totalLectures = studentRecords.length;
            const presentCount = studentRecords.filter(r => r.status === 'Present').length;
            const percent = totalLectures > 0 ? Math.round((presentCount / totalLectures) * 100) : 0;

            if (totalLectures > 0) {
                totalClassPercentageSum += percent;
                studentCountWithAttendance++;
            }

            return {
                roll: student.rollNo,
                name: student.name,
                present: presentCount,
                total: totalLectures,
                percentage: percent,
                status: student.enrollmentStatus
            };
        });

        const classAverage = studentCountWithAttendance > 0 ? Math.round(totalClassPercentageSum / studentCountWithAttendance) : 0;
        const badge = document.getElementById('report-att-average-badge');
        badge.textContent = `Class Average: ${classAverage}%`;
        badge.className = `badge ${classAverage < 70 ? 'badge-danger' : 'badge-success'}`;

        tbody.innerHTML = studentRows.map(row => {
            const rateColor = row.percentage < 60 ? 'red-text' : (row.percentage < 75 ? 'warning-text' : 'green-text');
            const isStruck = row.status === 'Struck Off';
            return `
            <tr class="${isStruck ? 'struck-off-row' : ''}">
                <td><strong>${row.roll}</strong></td>
                <td><strong>${row.name}</strong></td>
                <td>${row.present}</td>
                <td>${row.total}</td>
                <td><strong class="${rateColor}">${row.percentage}%</strong></td>
                <td>
                    <div class="comparison-bar-container">
                        <span style="font-size: 0.8rem; width: 35px; text-align:right;">${row.percentage}%</span>
                        <div class="comparison-bar-track">
                            <div class="comparison-bar-fill" style="width: ${row.percentage}%;"></div>
                            <div class="comparison-bar-avg-line" style="left: ${classAverage}%;" title="Class Avg: ${classAverage}%"></div>
                        </div>
                        <span style="font-size: 0.75rem; color: var(--text-muted);">Avg: ${classAverage}%</span>
                    </div>
                </td>
            </tr>
        `;
        }).join('');
    }

    function runExamMasterReport() {
        const className = document.getElementById('report-exam-class').value;
        const subjectScope = document.getElementById('report-exam-subject').value;

        if (!className) return;

        const classStudents = DB.students.filter(s => s.classSection === className);
        const tbody = document.getElementById('report-exam-table-body');
        const headerRow = document.getElementById('report-exam-header-row');

        headerRow.innerHTML = `
        <th>Roll No</th>
        <th>Student Name</th>
        <th>Weekly Tests Avg</th>
        <th>Monthly Tests Avg</th>
        <th>Sendup Exam</th>
        <th>Preboard Exam</th>
        <th>Composite Class Avg</th>
        <th>Action</th>
    `;

        if (classStudents.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center">No students enrolled in class ${className}.</td></tr>`;
            return;
        }

        tbody.innerHTML = classStudents.map(student => {
            let grades = DB.grades.filter(g => g.studentId === student.id);
            if (subjectScope !== 'all') {
                grades = grades.filter(g => g.subject === subjectScope);
            }

            const filterGradesByType = (type) => grades.filter(g => g.examType === type);

            const calculateAvg = (gradeRecords) => {
                if (gradeRecords.length === 0) return '-';
                const sum = gradeRecords.reduce((acc, g) => acc + (g.marksObtained / g.maxMarks * 100), 0);
                return Math.round(sum / gradeRecords.length) + '%';
            };

            const weekly = calculateAvg(filterGradesByType('Weekly Test'));
            const monthly = calculateAvg(filterGradesByType('Monthly Test'));
            const sendup = calculateAvg(filterGradesByType('Sendup Exam'));
            const preboard = calculateAvg(filterGradesByType('Preboard Exam'));

            // Calculate a composite sessional score
            const scoreValues = [];
            [weekly, monthly, sendup, preboard].forEach(score => {
                if (score !== '-') scoreValues.push(parseInt(score));
            });
            const composite = scoreValues.length > 0 ? Math.round(scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length) + '%' : '-';

            return `
            <tr class="${student.enrollmentStatus === 'Struck Off' ? 'struck-off-row' : ''}">
                <td><strong>${student.rollNo}</strong></td>
                <td><strong>${student.name}</strong></td>
                <td>${weekly}</td>
                <td>${monthly}</td>
                <td>${sendup}</td>
                <td>${preboard}</td>
                <td><strong>${composite}</strong></td>
                <td>
                    <button class="btn-secondary-sm" onclick="showIndividualReportCard('${student.id}')">
                        <i class="fa-solid fa-id-card"></i> View Card
                    </button>
                </td>
            </tr>
        `;
        }).join('');
    }

    function showIndividualReportCard(studentId) {
        const student = DB.students.find(s => s.id === studentId);
        if (!student) return;

        const printArea = document.getElementById('report-card-print-area');
        const activeSubjects = getStudentActiveSubjects(student);
        const attendanceStats = calculateStudentAttendance(studentId);

        // Compute subject grade rows
        const subjectGradesRows = activeSubjects.map(sub => {
            const studentGrades = DB.grades.filter(g => g.studentId === studentId && g.subject === sub);

            const getVal = (type) => {
                const records = studentGrades.filter(g => g.examType === type);
                if (records.length === 0) return '-';
                const sum = records.reduce((acc, g) => acc + (g.marksObtained / g.maxMarks * 100), 0);
                return Math.round(sum / records.length);
            };

            const w = getVal('Weekly Test');
            const m = getVal('Monthly Test');
            const s = getVal('Sendup Exam');
            const p = getVal('Preboard Exam');

            const scoreValues = [];
            [w, m, s, p].forEach(val => {
                if (val !== '-') scoreValues.push(val);
            });

            const overall = scoreValues.length > 0 ? Math.round(scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length) : 0;

            let letterGrade = 'F';
            if (scoreValues.length === 0) letterGrade = '-';
            else if (overall >= 90) letterGrade = 'A+';
            else if (overall >= 80) letterGrade = 'A';
            else if (overall >= 70) letterGrade = 'B';
            else if (overall >= 60) letterGrade = 'C';
            else if (overall >= 50) letterGrade = 'D';

            const subAtt = attendanceStats.subjects[sub] || { percentage: 0 };

            return `
            <tr>
                <td><strong>${sub}</strong></td>
                <td>${subAtt.percentage}%</td>
                <td>${w !== '-' ? w + '%' : '-'}</td>
                <td>${m !== '-' ? m + '%' : '-'}</td>
                <td>${s !== '-' ? s + '%' : '-'}</td>
                <td>${p !== '-' ? p + '%' : '-'}</td>
                <td><strong class="${overall < 50 ? 'red-text' : 'green-text'}">${overall !== 0 ? overall + '%' : '-'}</strong></td>
                <td><span class="badge ${overall >= 60 ? 'badge-success' : 'badge-danger'}">${letterGrade}</span></td>
            </tr>
        `;
        }).join('');

        // Overall metrics
        const overallGrades = DB.grades.filter(g => g.studentId === studentId);
        const sessionalGradeAvg = overallGrades.length > 0
            ? Math.round(overallGrades.reduce((sum, g) => sum + (g.marksObtained / g.maxMarks * 100), 0) / overallGrades.length)
            : 0;

        let totalLetterGrade = 'F';
        if (overallGrades.length === 0) totalLetterGrade = '-';
        else if (sessionalGradeAvg >= 90) totalLetterGrade = 'A+';
        else if (sessionalGradeAvg >= 80) totalLetterGrade = 'A';
        else if (sessionalGradeAvg >= 70) totalLetterGrade = 'B';
        else if (sessionalGradeAvg >= 60) totalLetterGrade = 'C';
        else if (sessionalGradeAvg >= 50) totalLetterGrade = 'D';

        const dCount = DB.disciplinaryActions.filter(a => a.studentId === studentId && !a.details.includes("Attendance Warning")).length;

        printArea.innerHTML = `
        <div class="report-card-print">
            <div class="report-card-print-header">
                <h2>APEX COLLEGE</h2>
                <p>Sessional Master Report Card • Academic Session ${new Date().getFullYear()}</p>
            </div>

            <div class="student-meta-grid">
                <div class="student-meta-item"><strong>Student Name:</strong> <span>${student.name}</span></div>
                <div class="student-meta-item"><strong>Roll Number:</strong> <span>${student.rollNo}</span></div>
                <div class="student-meta-item"><strong>Class Section:</strong> <span>${student.classSection}</span></div>
                <div class="student-meta-item"><strong>Enrollment Status:</strong> <span>${student.enrollmentStatus}</span></div>
                <div class="student-meta-item"><strong>Overall Attendance:</strong> <span class="${attendanceStats.overall < 70 ? 'red-text' : 'green-text'} font-semibold">${attendanceStats.overall}%</span></div>
                <div class="student-meta-item"><strong>Disciplinary Alerts:</strong> <span>${dCount} Actions Logged</span></div>
            </div>

            <table class="data-table" style="width: 100%; border: 1px solid var(--card-border); margin-bottom: 25px;">
                <thead>
                    <tr style="background: rgba(0, 0, 0, 0.2);">
                        <th>Subject Course</th>
                        <th>Att Rate</th>
                        <th>Weekly Avg</th>
                        <th>Monthly Avg</th>
                        <th>Sendup</th>
                        <th>Preboard</th>
                        <th>Subject Avg</th>
                        <th>Grade</th>
                    </tr>
                </thead>
                <tbody>
                    ${subjectGradesRows}
                </tbody>
            </table>

            <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 50px; padding-top: 30px; border-top: 1px dashed var(--card-border);">
                <div>
                    <p style="font-size: 0.95rem;">Composite Sessional Grade Average: <strong>${sessionalGradeAvg}%</strong> (${totalLetterGrade})</p>
                    <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 5px;">Printed on: ${formatDate(new Date())}</p>
                </div>
                <div style="text-align: center; width: 220px; border-top: 1px solid var(--text-muted); padding-top: 8px;">
                    <p style="font-size: 0.85rem; font-weight: 600;">M. Shahid Nadeem</p>
                    <p style="font-size: 0.75rem; color: var(--text-muted);">Head, Department of Mathematics</p>
                </div>
            </div>
        </div>
    `;

        toggleReportCardModal(true);
    }

    function toggleReportCardModal(show) {
        const modal = document.getElementById('report-card-modal');
        modal.classList.toggle('hidden', !show);
    }

    function closeReportCardModal(e) {
        toggleReportCardModal(false);
    }

    function printReportCard() {
        window.print();
    }
}


async function loadStudents() {
    const response = await fetch(
        "http://127.0.0.1:8000/api/students/"
    );

    const students = await response.json();

    console.log(students);
}