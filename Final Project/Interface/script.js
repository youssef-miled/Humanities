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
        const data = await response.json();

        if (data.status === 'success') {
            currentUser = data.user;
            initSession();
        } else {
            alert(data.message);
        }
    } catch (e) {
        console.error("Login Error:", e);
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
    const div = document.getElementById('dash-content');
    // Display dashboard based on role
    if(currentUser.role === 'student') {
        div.innerHTML = `<h2>Welcome, ${currentUser.username}</h2><p>Engineering Class: ${currentUser.class_group}</p>`;
    } else {
        div.innerHTML = `<h2>Professor ${currentUser.username}</h2><p>Faculty Dashboard</p>`;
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