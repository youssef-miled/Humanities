// --- GLOBAL STATE ---
let currentUser = null;
let db = { 
    homework: [], 
    grades: [], 
    attendance: [], 
    absences: [], 
    resources: [], 
    excuses: [], 
    visits: [] 
};

// --- NAVIGATION ---
function navTo(sectionId, element) {
    document.querySelectorAll('.section-view').forEach(el => el.classList.remove('active'));
    document.getElementById(sectionId + '-section').classList.add('active');
    
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    if(element) element.classList.add('active');

    if(sectionId === 'smartgrid') loadTimetable();
}

// --- AUTH ---
function switchAuth(mode) {
    document.getElementById('form-login').style.display = mode === 'login' ? 'block' : 'none';
    document.getElementById('form-signup').style.display = mode === 'signup' ? 'block' : 'none';
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active'));
}

function toggleSignupFields() {
    const role = document.getElementById('signupRole').value;
    document.getElementById('student-only-fields').style.display = role === 'student' ? 'block' : 'none';
}

async function login() {
    const u = document.getElementById('loginUser').value;
    const p = document.getElementById('loginPass').value;

    const formData = new FormData();
    formData.append('action', 'login');
    formData.append('username', u);
    formData.append('password', p);

    try {
        const response = await fetch('api.php', { method: 'POST', body: formData });
        const text = await response.text(); 
        
        try {
            const data = JSON.parse(text);
            if (data.status === 'success') {
                currentUser = data.user;
                initSession();
            } else {
                alert(data.message);
            }
        } catch (err) {
            console.error("Server Error:", text);
            alert("Server connection failed. Check console.");
        }
    } catch (e) {
        console.error("Network Error:", e);
    }
}

async function signup() {
    const formData = new FormData();
    formData.append('action', 'signup');
    formData.append('username', document.getElementById('signupUser').value);
    formData.append('password', document.getElementById('signupPass').value);
    formData.append('role', document.getElementById('signupRole').value);
    formData.append('address', document.getElementById('signupAddress').value);
    
    if(document.getElementById('signupRole').value === 'student') {
        formData.append('class_group', document.getElementById('signupClassGroup').value);
        formData.append('hobbies', document.getElementById('signupHobbies').value);
    }

    const response = await fetch('api.php', { method: 'POST', body: formData });
    const data = await response.json();
    
    if(data.status === 'success') {
        alert("Account Created!");
        switchAuth('login');
    } else {
        alert("Error: " + data.message);
    }
}

async function initSession() {
    document.getElementById('auth-section').classList.remove('active');
    document.getElementById('sidebar').style.display = 'flex';
    document.getElementById('userInfo').style.display = 'flex';
    document.getElementById('userBadge').textContent = currentUser.username;
    
    await loadDashboardData();

    setupDashboard();
    navTo('dashboard', document.querySelector('.nav-item'));
}

async function loadDashboardData() {
    const formData = new FormData();
    formData.append('action', 'get_dashboard_data');
    formData.append('username', currentUser.username);
    
    const response = await fetch('api.php', { method: 'POST', body: formData });
    const result = await response.json();
    
    if(result.status === 'success') {
        db = result.data; 
    }
}

function logout() { location.reload(); }

// --- DASHBOARD RENDERER ---
function setupDashboard() {
    const container = document.getElementById('dash-content');
    if (!container) return;
    
    container.innerHTML = "";

    const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    const setDisplay = (id, style) => { const el = document.getElementById(id); if (el) el.style.display = style; };

    setText('set-user', currentUser.username);
    setText('set-role', currentUser.role);
    setText('set-addr', currentUser.address);
    
    // PROFESSOR LOGIC
    if(currentUser.role === 'professor') {
        setDisplay('nav-smartgrid', 'none'); 
        setDisplay('resource-upload-box', 'block');
        setDisplay('hobby-settings', 'none');
        setDisplay('class-settings', 'none');

        container.innerHTML = `
            <h2>PROFESSOR CONTROL PANEL</h2>
            <div class="stats-grid">
                <div class="stat-card"><div class="stat-val">120</div><div class="stat-label">Students</div></div>
                <div class="stat-card"><div class="stat-val" id="p-hw-count">0</div><div class="stat-label">Active HW</div></div>
            </div>
            <div class="grid-layout">
                <div class="card">
                    <h3>Attendance Input</h3>
                    <input type="text" id="attName" placeholder="Student ID/Name" class="input-control">
                    <select id="attStatus" class="input-control"><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option></select>
                    <button onclick="profAction('attendance')">Record Data</button>
                </div>
                <div class="card">
                    <h3>Assign Homework</h3>
                    <input type="text" id="hwTitle" placeholder="Title" class="input-control">
                    <input type="date" id="hwDue" class="input-control">
                    <button onclick="profAction('homework')">Assign</button>
                </div>
                <div class="card">
                    <h3>Excuses Inbox</h3>
                    <div id="profExcusesList">Loading...</div>
                </div>
            </div>
        `;
        updateProfLists();
    } 
    
    // STUDENT LOGIC
    else {
        setDisplay('nav-smartgrid', 'flex'); 
        setDisplay('hobby-settings', 'block');
        setDisplay('class-settings', 'block');
        setDisplay('resource-upload-box', 'none');
        
        const hInput = document.getElementById('editHobbiesInput');
        if(hInput) hInput.value = currentUser.hobbies || "";
        
        setText('current-class-display', currentUser.class_group || "None");
        const cInput = document.getElementById('editClassInput');
        if(cInput) cInput.value = currentUser.class_group || "1A";

        container.innerHTML = `
            <h2>STUDENT OVERVIEW</h2>
            <div class="stats-grid">
                <div class="stat-card"><div class="stat-val" id="s-hw-count">0</div><div class="stat-label">Assignments</div></div>
                <div class="stat-card"><div class="stat-val">--</div><div class="stat-label">Avg Grade</div></div>
            </div>
            <div class="grid-layout">
                <div class="card">
                    <h3>My Attendance</h3>
                    <div id="studentAttendanceList">Loading...</div>
                </div>
                <div class="card">
                    <h3>Active Homework</h3>
                    <div id="studentHwList">Loading...</div>
                </div>
                <div class="card">
                    <h3>My Grades</h3>
                    <div id="studentGradeList">Loading...</div>
                </div>
                <div class="card">
                    <h3>Hometown Visit</h3>
                    <input type="date" id="visitDate" class="input-control">
                    <button onclick="studentAction('visit')">Schedule Trip</button>
                    <div id="visitList" style="margin-top:10px;"></div>
                </div>
            </div>
        `;
        updateStudentLists();
    }
}

// --- ACTIONS ---
async function profAction(type) {
    if(type === 'attendance') {
        const formData = new FormData();
        formData.append('action', 'record_attendance');
        formData.append('student_username', document.getElementById('attName').value);
        formData.append('status', document.getElementById('attStatus').value);
        await fetch('api.php', { method: 'POST', body: formData });
        alert("Attendance Recorded");
    }
    if(type === 'homework') {
        alert("Homework Assigned (Demo)");
    }
}

async function studentAction(type) {
    if(type === 'visit') {
        const date = document.getElementById('visitDate').value;
        db.visits.push({date, student: currentUser.username});
        updateStudentLists();
    }
}

async function uploadResource() {
    const title = document.getElementById('newResTitle').value;
    db.resources.push({title, date: new Date().toLocaleDateString()});
    renderResourcesPage();
}

async function updateClassGroup() {
    const newClass = document.getElementById('editClassInput').value;
    const formData = new FormData();
    formData.append('action', 'update_class');
    formData.append('user_id', currentUser.id);
    formData.append('class_group', newClass);
    await fetch('api.php', { method: 'POST', body: formData });
    currentUser.class_group = newClass;
    document.getElementById('current-class-display').textContent = newClass;
    loadTimetable();
    alert("Class Updated");
}

async function updateHobbies() {
    const newVal = document.getElementById('editHobbiesInput').value;
    const formData = new FormData();
    formData.append('action', 'update_hobbies');
    formData.append('user_id', currentUser.id);
    formData.append('hobbies', newVal);
    await fetch('api.php', { method: 'POST', body: formData });
    alert("AI Updated");
}

// --- LIST UPDATERS ---
function updateProfLists() {
    if(document.getElementById('p-hw-count')) 
        document.getElementById('p-hw-count').innerText = (db.homework || []).length;
    
    const excusesContainer = document.getElementById('profExcusesList');
    if (excusesContainer) {
        const list = db.excuses || [];
        excusesContainer.innerHTML = list.length ? list.map(e => 
            `<div class="list-item"><strong>${e.student}</strong><small>${e.date}</small></div>`
        ).join('') : '<div class="list-item"><small>No pending excuses.</small></div>';
    }
}

function updateStudentLists() {
    if(document.getElementById('s-hw-count'))
        document.getElementById('s-hw-count').innerText = (db.homework || []).length;
        
    const attList = document.getElementById('studentAttendanceList');
    if(attList) {
        const list = db.attendance || [];
        attList.innerHTML = list.length ? list.map(a => {
            let color = '#fff', bg = '#333';
            if(a.status=='present') { color='#10b981'; bg='rgba(16, 185, 129, 0.1)'; }
            else if(a.status=='absent') { color='#ef4444'; bg='rgba(239, 68, 68, 0.1)'; }
            else { color='#f59e0b'; bg='rgba(245, 158, 11, 0.1)'; }
            return `<div class="list-item"><strong>${a.date}</strong><span class="tag" style="color:${color}; background:${bg}; border:1px solid ${color}">${a.status.toUpperCase()}</span></div>`;
        }).join('') : '<div class="list-item"><small>No attendance records.</small></div>';
    }

    const hwList = document.getElementById('studentHwList');
    if(hwList) {
        const list = db.homework || [];
        hwList.innerHTML = list.length ? 
            list.map(h => `<div class="list-item"><strong>${h.title}</strong><small>${h.due}</small></div>`).join('') :
            '<div class="list-item"><small>No active homework</small></div>';
    }
    
    const visitList = document.getElementById('visitList');
    if(visitList) {
        const list = db.visits || [];
        visitList.innerHTML = list.map(v => `<div class="list-item"><small>Trip: ${v.date}</small></div>`).join('');
    }
    
    const gradeList = document.getElementById('studentGradeList');
    if(gradeList) gradeList.innerHTML = '<div class="list-item"><small>No grades.</small></div>';
}

function renderResourcesPage() {
    const list = document.getElementById('fullResourceList');
    if(list) {
        const resources = db.resources || [];
        list.innerHTML = resources.map(r => `<div class="list-item"><strong>${r.title}</strong><small>${r.date}</small></div>`).join('');
    }
}

// --- CALENDAR ---
async function loadTimetable() {
    if(!currentUser || !currentUser.class_group) return;
    const classDisplay = document.getElementById('userClassDisplay');
    if (classDisplay) classDisplay.innerText = currentUser.class_group;
    
    const response = await fetch(`api.php?action=get_timetable&class_group=${currentUser.class_group}`);
    const result = await response.json();
    if(result.status === 'success') renderCalendarTable(result.data);
}

function renderCalendarTable(data) {
    const table = document.getElementById('smartGridTable');
    table.innerHTML = "";
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const times = ["08:30:00", "10:15:00", "13:00:00", "14:45:00"];
    
    let head = "<tr><th>Time</th>";
    days.forEach(d => head += `<th>${d}</th>`);
    table.innerHTML += head + "</tr>";
    
    times.forEach(time => {
        let row = `<tr><td>${time.substring(0,5)}</td>`;
        days.forEach(day => {
            const session = data.find(d => d.day_name === day && d.start_time === time);
            if(session) {
                row += `<td><div class="cal-slot-class">${session.subject}<br><small>${session.room}</small></div></td>`;
            } else {
                row += `<td><span style="opacity:0.3">Free</span></td>`;
            }
        });
        table.innerHTML += row + "</tr>";
    });
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('input, select, textarea').forEach(input => {
        input.addEventListener('focus', () => input.style.boxShadow = "0 0 5px var(--accent-blue)");
        input.addEventListener('blur', () => input.style.boxShadow = "none");
    });
});