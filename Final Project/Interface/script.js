let currentUser = null;

// --- LINK 1: PAGE NAVIGATION ---
// Links sidebar items to section-views in HTML
function navTo(sectionId, element) {
    document.querySelectorAll('.section-view').forEach(el => el.classList.remove('active'));
    document.getElementById(sectionId + '-section').classList.add('active');
    
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    if(element) element.classList.add('active');

    // If accessing smartgrid, force load data
    if(sectionId === 'smartgrid') loadTimetable();
}

// --- LINK 2: AUTHENTICATION HANDLERS ---
// Links to api.php for login/signup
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
        
        // --- DIAGNOSTIC CODE START ---
        // 1. Get the raw text from the server
        const responseText = await response.text();
        console.log("RAW SERVER RESPONSE:", responseText); // LOOK AT THIS IN CONSOLE

        // 2. Check if the response is empty
        if (!responseText) {
            throw new Error("Server returned empty response");
        }

        // 3. Try to parse the text as JSON
        const data = JSON.parse(responseText);
        // --- DIAGNOSTIC CODE END ---

        if (data.status === 'success') {
            currentUser = data.user;
            initSession();
        } else {
            alert(data.message);
        }
    } catch (e) {
        console.error("Login Error:", e);
        alert("Connection Error. Please check the Console (F12) for the 'RAW SERVER RESPONSE' message.");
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

function initSession() {
    document.getElementById('auth-section').classList.remove('active');
    document.getElementById('sidebar').style.display = 'flex';
    document.getElementById('userInfo').style.display = 'flex';
    document.getElementById('userBadge').textContent = currentUser.username;
    
    // Fill Settings
    document.getElementById('set-user').innerText = currentUser.username;
    document.getElementById('set-role').innerText = currentUser.role;
    // Show class group if student
    if(currentUser.role === 'student' && currentUser.class_group) {
        document.getElementById('set-addr').innerHTML = currentUser.address + ` <br>(Class ${currentUser.class_group})`;
    } else {
        document.getElementById('set-addr').innerText = currentUser.address;
    }
    
    if(currentUser.role === 'student') {
        document.getElementById('hobby-settings').style.display = 'block';
        document.getElementById('editHobbiesInput').value = currentUser.hobbies || "";
    }
    
    setupDashboard();
    navTo('dashboard', document.querySelector('.nav-item'));
}

function logout() { location.reload(); }
function setupDashboard() {
    const container = document.getElementById('dash-content');
    if (!container) return; // Safety check
    
    container.innerHTML = "";

    // Helper function to safely set text
    const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    // Helper function to safely set style
    const setDisplay = (id, style) => {
        const el = document.getElementById(id);
        if (el) el.style.display = style;
    };

    // Common Settings Fill
    setText('set-user', currentUser.username);
    setText('set-role', currentUser.role);
    setText('set-addr', currentUser.address);
    
    // --- STUDENT LOGIC ---
    if(currentUser.role === 'student') {
        setDisplay('hobby-settings', 'block');
        setDisplay('class-settings', 'block'); 
        
        // Safely set values for inputs
        const hobbyInput = document.getElementById('editHobbiesInput');
        if (hobbyInput) hobbyInput.value = currentUser.hobbies || "";
        
        setText('current-class-display', currentUser.class_group || "None");
        
        const classInput = document.getElementById('editClassInput');
        if (classInput) classInput.value = currentUser.class_group || "1A";
    }

    // --- PROFESSOR LOGIC ---
    if(currentUser.role === 'professor') {
        setDisplay('resource-upload-box', 'block');
        
        container.innerHTML = `
            <h2>PROFESSOR CONTROL PANEL</h2>
            <div class="stats-grid">
                <div class="stat-card"><div class="stat-val">120</div><div class="stat-label">Students</div></div>
                <div class="stat-card"><div class="stat-val" id="p-hw-count">0</div><div class="stat-label">Active HW</div></div>
                <div class="stat-card"><div class="stat-val" id="p-abs-count">0</div><div class="stat-label">My Absences</div></div>
            </div>
            <div class="grid-layout">
                <div class="card">
                    <h3>Attendance</h3>
                    <input type="text" id="attName" placeholder="Student Name" class="input-control">
                    <select id="attStatus" class="input-control"><option>Present</option><option>Absent</option></select>
                    <button onclick="profAction('attendance')">Record</button>
                </div>
                <div class="card">
                    <h3>Announce Absence</h3>
                    <input type="date" id="absDate" class="input-control">
                    <input type="text" id="absReason" placeholder="Reason" class="input-control">
                    <button onclick="profAction('announce')">Broadcast</button>
                </div>
                </div>
        `;
        updateProfLists(); 
    } 
    // --- STUDENT DASHBOARD HTML ---
    else {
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
                    <input type="date" id="visitDate" class="input-control">
                    <button onclick="studentAction('visit')">Schedule</button>
                    <div id="visitList" style="margin-top:10px;"></div>
                </div>
            </div>
        `;
        updateStudentLists(); 
    }
}
async function updateClassGroup() {
    const newClass = document.getElementById('editClassInput').value;
    
    // Create form data for API
    const formData = new FormData();
    formData.append('action', 'update_class'); // We need to add this to PHP next
    formData.append('user_id', currentUser.id);
    formData.append('class_group', newClass);
    
    try {
        const response = await fetch('api.php', { method: 'POST', body: formData });
        const data = await response.json();
        
        if(data.status === 'success') {
            currentUser.class_group = newClass;
            document.getElementById('current-class-display').textContent = newClass;
            alert("Class updated to " + newClass + ". Timetable will refresh.");
            
            // Refresh data
            loadTimetable(); 
        } else {
            alert("Error updating class");
        }
    } catch(e) {
        console.error(e);
        alert("Connection error");
    }
}


// --- LINK 3: DATABASE TIMETABLE LOADING ---
async function loadTimetable() {
    if(!currentUser || !currentUser.class_group) return;
    
    // Links to api.php action=get_timetable
    const response = await fetch(`api.php?action=get_timetable&class_group=${currentUser.class_group}`);
    const result = await response.json();
    
    if(result.status === 'success') {
        renderCalendarTable(result.data);
    }
}

function renderCalendarTable(data) {
    const table = document.getElementById('smartGridTable');
    table.innerHTML = "";
    
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    // Defining specific time slots based on your provided data
    const times = ["08:30:00", "10:15:00", "13:00:00", "14:45:00"]; 
    
    // Header Row
    let head = "<tr><th>Time</th>";
    days.forEach(d => head += `<th>${d}</th>`);
    table.innerHTML += head + "</tr>";
    
    // Generate Rows
    times.forEach(time => {
        let displayTime = time.substring(0,5);
        let row = `<tr><td>${displayTime}</td>`;
        
        days.forEach(day => {
            // Find class in DB data matching Day and Time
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

// --- LINK 4: HOBBY UPDATE ---
async function updateHobbies() {
    const newVal = document.getElementById('editHobbiesInput').value;
    const formData = new FormData();
    formData.append('action', 'update_hobbies');
    formData.append('user_id', currentUser.id);
    formData.append('hobbies', newVal);
    
    await fetch('api.php', { method: 'POST', body: formData });
    currentUser.hobbies = newVal;
    alert("AI Preferences Updated");
}

// --- LINK 5: INPUT CONTROLS (Your Specific Request) ---
// This function finds ALL inputs and adds visual focus effects
document.addEventListener('DOMContentLoaded', () => {
    const inputs = document.querySelectorAll('input, select, textarea');
    
    inputs.forEach(input => {
        // Add style on click/focus
        input.addEventListener('focus', () => {
            input.style.boxShadow = "0 0 8px var(--accent-blue)";
            input.style.borderColor = "var(--accent-blue)";
        });
        
        // Remove style on blur (click away)
        input.addEventListener('blur', () => {
            input.style.boxShadow = "none";
            input.style.borderColor = "var(--border-color)";
        });
    });
});
// --- LIST UPDATERS (Paste this at the bottom of script.js) ---

function updateProfLists() {
    // 1. Update Stats
    document.getElementById('p-hw-count').innerText = db.homework.length;
    document.getElementById('p-abs-count').innerText = db.absences.length;
    
    // 2. Update Excuses List
    const excusesContainer = document.getElementById('profExcusesList');
    if (excusesContainer) {
        if (db.excuses.length === 0) {
            excusesContainer.innerHTML = '<div class="list-item"><small>No pending excuses.</small></div>';
        } else {
            excusesContainer.innerHTML = db.excuses.map(e => 
                `<div class="list-item">
                    <strong>${e.student}</strong>
                    <small>${e.date}: ${e.reason}</small>
                 </div>`
            ).join('');
        }
    }
}

function updateStudentLists() {
    // 1. Update Stats
    document.getElementById('s-hw-count').innerText = db.homework.length;
    
    // 2. Update Homework List
    const hwList = document.getElementById('studentHwList');
    if (hwList) {
        if (db.homework.length === 0) {
            hwList.innerHTML = '<div class="list-item"><small>No active homework.</small></div>';
        } else {
            hwList.innerHTML = db.homework.map(h => 
                `<div class="list-item">
                    <strong style="color:${h.priority==='high'?'#ef4444':'inherit'}">${h.title}</strong>
                    <small>Due: ${h.due}</small>
                 </div>`
            ).join('');
        }
    }

    // 3. Update Grades List
    const gradeList = document.getElementById('studentGradeList');
    if (gradeList) {
        // Filter grades for current user OR demo user
        const myGrades = db.grades.filter(g => g.student === currentUser.username || g.student === 'demo');
        
        if (myGrades.length === 0) {
            gradeList.innerHTML = '<div class="list-item"><small>No grades recorded.</small></div>';
        } else {
            gradeList.innerHTML = myGrades.map(g => 
                `<div class="list-item">
                    <strong>${g.subject}</strong>
                    <span class="tag tag-green">${g.val}/20</span>
                 </div>`
            ).join('');
        }
    }

    // 4. Update Visits List
    const visitList = document.getElementById('visitList');
    if (visitList) {
        const myVisits = db.visits.filter(v => v.student === currentUser.username);
        visitList.innerHTML = myVisits.map(v => 
            `<div class="list-item"><small>Trip Scheduled: ${v.date}</small></div>`
        ).join('');
    }
}