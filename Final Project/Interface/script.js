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

// --- LINK 1: PAGE NAVIGATION ---
function navTo(sectionId, element) {
    document.querySelectorAll('.section-view').forEach(el => el.classList.remove('active'));
    document.getElementById(sectionId + '-section').classList.add('active');
    
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    if(element) element.classList.add('active');

    if(sectionId === 'smartgrid') loadTimetable();
}

// --- LINK 2: AUTHENTICATION ---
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
    
    // Load Dashboard Data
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

    // Helper functions
    const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    const setDisplay = (id, style) => { const el = document.getElementById(id); if (el) el.style.display = style; };

    setText('set-user', currentUser.username);
    setText('set-role', currentUser.role);
    setText('set-addr', currentUser.address);
    
    // ============================================
    // LOGIC: PROFESSOR
    // ============================================
    if(currentUser.role === 'professor') {
        // 1. Disable SmartGrid
        setDisplay('nav-smartgrid', 'none'); 
        
        // 2. Enable Resource Upload
        setDisplay('resource-upload-box', 'block');
        
        // 3. Hide Student Settings
        setDisplay('hobby-settings', 'none');
        setDisplay('class-settings', 'none');

        // 4. GENERATE FULL PROFESSOR DASHBOARD
        container.innerHTML = `
            <h2>PROFESSOR CONTROL PANEL</h2>
            <div class="stats-grid">
                <div class="stat-card"><div class="stat-val">120</div><div class="stat-label">Students</div></div>
                <div class="stat-card"><div class="stat-val" id="p-hw-count">0</div><div class="stat-label">Active HW</div></div>
                <div class="stat-card"><div class="stat-val" id="p-abs-count">0</div><div class="stat-label">My Absences</div></div>
            </div>

            <div class="grid-layout">
                <div class="card">
                    <h3>Attendance Input</h3>
                    <input type="text" id="attName" placeholder="Student ID/Name" class="input-control">
                    <select id="attStatus" class="input-control"><option>Present</option><option>Absent</option><option>Late</option></select>
                    <button onclick="profAction('attendance')">Record Data</button>
                </div>

                <div class="card">
                    <h3>Announce Absence</h3>
                    <input type="date" id="absDate" class="input-control">
                    <input type="text" id="absReason" placeholder="Reason (e.g. Conference)" class="input-control">
                    <button onclick="profAction('announce')">Broadcast</button>
                </div>

                <div class="card">
                    <h3>Assign Homework</h3>
                    <input type="text" id="hwTitle" placeholder="Title" class="input-control">
                    <input type="date" id="hwDue" class="input-control">
                    <select id="hwPrio" class="input-control"><option value="normal">Normal</option><option value="high">High Priority</option></select>
                    <button onclick="profAction('homework')">Assign</button>
                </div>

                <div class="card">
                    <h3>Gradebook</h3>
                    <input type="text" id="grName" placeholder="Student" class="input-control">
                    <input type="text" id="grSub" placeholder="Subject" class="input-control">
                    <input type="number" id="grVal" placeholder="Grade (0-20)" class="input-control">
                    <button onclick="profAction('grade')">Submit</button>
                </div>

                <div class="card">
                    <h3>Broadcast Message</h3>
                    <input type="text" id="msgContent" placeholder="Message to class..." class="input-control">
                    <button onclick="profAction('message')">Send Notification</button>
                </div>

                <div class="card">
                    <h3>Excuses Inbox</h3>
                    <div id="profExcusesList">Loading...</div>
                </div>
            </div>
        `;
        updateProfLists();
    } 
    
    // ============================================
    // LOGIC: STUDENT
    // ============================================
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
                    <h3>Active Homework</h3>
                    <div id="studentHwList">Loading...</div>
                </div>
                <div class="card">
                    <h3>My Grades</h3>
                    <div id="studentGradeList">Loading...</div>
                </div>
                <div class="card">
                    <h3>Hometown Visit</h3>
                    <p style="font-size:12px;color:gray;margin-bottom:10px;">Plan return to ${currentUser.address}</p>
                    <input type="date" id="visitDate" class="input-control">
                    <button onclick="studentAction('visit')">Schedule Trip</button>
                    <div id="visitList" style="margin-top:10px;"></div>
                </div>
                <div class="card">
                    <h3>Submit Excuse</h3>
                    <input type="date" id="excDate" class="input-control">
                    <input type="text" id="excReason" placeholder="Reason" class="input-control">
                    <button onclick="studentAction('excuse')">Submit</button>
                </div>
            </div>
        `;
        updateStudentLists();
    }
}

// --- ACTIONS ---
async function profAction(type) {
    if(type === 'attendance') {
        const name = document.getElementById('attName').value;
        const status = document.getElementById('attStatus').value;
        
        const formData = new FormData();
        formData.append('action', 'record_attendance');
        formData.append('student_username', name);
        formData.append('status', status);

        const response = await fetch('api.php', { method: 'POST', body: formData });
        const result = await response.json();
        
        if(result.status === 'success') {
            alert("Attendance Recorded for " + name);
        } else {
            alert("Error recording attendance");
        }
    }
    // ... keep existing homework/announce logic ...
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
    currentUser.hobbies = newVal;
    alert("AI Updated");
}

// --- LIST UPDATERS ---
function updateProfLists() {
    // 1. Update Stats (With Safety Checks)
    // We use (db.homework || []) so if it's missing, it counts as 0 instead of crashing
    if(document.getElementById('p-hw-count')) 
        document.getElementById('p-hw-count').innerText = (db.homework || []).length;
    
    if(document.getElementById('p-abs-count'))
        document.getElementById('p-abs-count').innerText = (db.absences || []).length;
    
    // 2. Update Excuses List
    const excusesContainer = document.getElementById('profExcusesList');
    const excusesList = db.excuses || []; // Safety check

    if (excusesContainer) {
        if (excusesList.length === 0) {
            excusesContainer.innerHTML = '<div class="list-item"><small>No pending excuses.</small></div>';
        } else {
            excusesContainer.innerHTML = excusesList.map(e => 
                `<div class="list-item">
                    <strong>${e.student}</strong>
                    <small>${e.date}: ${e.reason}</small>
                 </div>`
            ).join('');
        }
    }
}

function updateStudentLists() {
    // ... existing homework logic ...
    
    // NEW: ATTENDANCE LIST
    const attList = document.getElementById('studentAttendanceList');
    if(attList) {
        const myAttendance = db.attendance || [];
        if (myAttendance.length === 0) {
            attList.innerHTML = '<div class="list-item"><small>No attendance records.</small></div>';
        } else {
            attList.innerHTML = myAttendance.map(a => {
                let color = '#fff';
                if(a.status === 'present') color = 'var(--status-green)';
                if(a.status === 'absent') color = 'var(--status-red)';
                if(a.status === 'late') color = 'var(--status-gold)';
                
                return `<div class="list-item">
                            <strong>${a.date}</strong>
                            <span class="tag" style="color:${color}; border:1px solid ${color}">${a.status.toUpperCase()}</span>
                        </div>`;
            }).join('');
        }
    }

    // ... existing grades/visits logic ...
}
    
    const gradeList = document.getElementById('studentGradeList');
    if(gradeList) {
        const myGrades = db.grades.filter(g => g.student === currentUser.username || g.student === 'demo');
        gradeList.innerHTML = myGrades.length ? 
            myGrades.map(g => `<div class="list-item"><strong>${g.subject}</strong><span class="tag tag-green">${g.val}/20</span></div>`).join('') :
            '<div class="list-item"><small>No grades recorded</small></div>';
    }

    const visitList = document.getElementById('visitList');
    if(visitList) {
        const myVisits = db.visits.filter(v => v.student === currentUser.username);
        visitList.innerHTML = myVisits.map(v => `<div class="list-item"><small>Trip: ${v.date}</small></div>`).join('');
    }
}

function renderResourcesPage() {
    const list = document.getElementById('fullResourceList');
    if(list) {
        list.innerHTML = db.resources.map(r => `<div class="list-item"><strong>${r.title}</strong><small>${r.date}</small></div>`).join('');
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

// --- INPUT VISUALS ---
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('input, select, textarea').forEach(input => {
        input.addEventListener('focus', () => input.style.boxShadow = "0 0 5px var(--accent-blue)");
        input.addEventListener('blur', () => input.style.boxShadow = "none");
    });
});