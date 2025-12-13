<?php
header('Content-Type: application/json');
require 'db_connect.php';

$action = $_POST['action'] ?? $_GET['action'] ?? '';

// --- LOGIN ---
if ($action === 'login') {
    $username = $_POST['username'];
    $password = $_POST['password'];
    $stmt = $conn->prepare("SELECT id, username, role, class_group, year_level, address, hobbies FROM users WHERE username = ? AND password = ?");
    $stmt->bind_param("ss", $username, $password);
    $stmt->execute();
    $result = $stmt->get_result();
    if ($result->num_rows > 0) {
        echo json_encode(['status' => 'success', 'user' => $result->fetch_assoc()]);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Invalid credentials']);
    }
} 

// --- SIGNUP ---
elseif ($action === 'signup') {
    $username = $_POST['username'];
    $password = $_POST['password'];
    $role = $_POST['role'];
    $address = $_POST['address'];
    $class_group = $_POST['class_group'] ?? '1A';
    $year = $_POST['year'] ?? 1;
    $hobbies = $_POST['hobbies'] ?? '';
    
    $stmt = $conn->prepare("INSERT INTO users (username, password, role, address, class_group, year_level, hobbies) VALUES (?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("sssssis", $username, $password, $role, $address, $class_group, $year, $hobbies);
    
    if ($stmt->execute()) echo json_encode(['status' => 'success']);
    else echo json_encode(['status' => 'error', 'message' => $stmt->error]);
} 

// --- GET DASHBOARD DATA ---
elseif ($action === 'get_dashboard_data') {
    $username = $_POST['username']; // Get current user
    
    // 1. Fetch Attendance for this user
    $att_stmt = $conn->prepare("SELECT * FROM attendance WHERE student_username = ? ORDER BY date DESC");
    $att_stmt->bind_param("s", $username);
    $att_stmt->execute();
    $att_result = $att_stmt->get_result();
    $attendance_data = [];
    while($row = $att_result->fetch_assoc()) $attendance_data[] = $row;

    // 2. Fetch Homework (Mock for now, or you can add a table)
    $homework_data = [
        ['title' => 'Thermodynamics Report', 'due' => '2025-12-20', 'priority' => 'high']
    ];

    // 3. Send all data back
    $data = [
        'homework' => $homework_data,
        'attendance' => $attendance_data, // Sending real DB data now
        'grades' => [],
        'resources' => [['title' => 'Course Syllabus', 'date' => '2025-09-01']],
        'visits' => [],
        'absences' => [],
        'excuses' => []
    ];
    echo json_encode(['status' => 'success', 'data' => $data]);
}

// --- RECORD ATTENDANCE (PROFESSOR) ---
elseif ($action === 'record_attendance') {
    $student = $_POST['student_username'];
    $status = $_POST['status'];
    $date = date('Y-m-d');

    $stmt = $conn->prepare("INSERT INTO attendance (student_username, status, date) VALUES (?, ?, ?)");
    $stmt->bind_param("sss", $student, $status, $date);
    
    if ($stmt->execute()) echo json_encode(['status' => 'success']);
    else echo json_encode(['status' => 'error']);
}

// --- TIMETABLE ---
elseif ($action === 'get_timetable') {
    $class_group = $_GET['class_group'];
    $stmt = $conn->prepare("SELECT * FROM timetable WHERE class_group = ? ORDER BY FIELD(day_name, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'), start_time");
    $stmt->bind_param("s", $class_group);
    $stmt->execute();
    $result = $stmt->get_result();
    $timetable = [];
    while($row = $result->fetch_assoc()) $timetable[] = $row;
    echo json_encode(['status' => 'success', 'data' => $timetable]);
}

// --- UPDATES ---
elseif ($action === 'update_class') {
    $user_id = $_POST['user_id'];
    $class_group = $_POST['class_group'];
    $stmt = $conn->prepare("UPDATE users SET class_group = ? WHERE id = ?");
    $stmt->bind_param("si", $class_group, $user_id);
    if($stmt->execute()) echo json_encode(['status' => 'success']);
    else echo json_encode(['status' => 'error']);
}
elseif ($action === 'update_hobbies') {
    $user_id = $_POST['user_id'];
    $hobbies = $_POST['hobbies'];
    $stmt = $conn->prepare("UPDATE users SET hobbies = ? WHERE id = ?");
    $stmt->bind_param("si", $hobbies, $user_id);
    if($stmt->execute()) echo json_encode(['status' => 'success']);
    else echo json_encode(['status' => 'error']);
}

$conn->close();
?>