<?php
header('Content-Type: application/json');
// Include database connection
require 'db_connect.php';

// Determine the action (from POST or GET)
$action = $_POST['action'] ?? $_GET['action'] ?? '';

// --- LOGIN HANDLER ---
if ($action === 'login') {
    $username = $_POST['username'];
    $password = $_POS<?php
header('Content-Type: application/json');
// Include database connection
require 'db_connect.php';

// Determine the action (from POST or GET)
$action = $_POST['action'] ?? $_GET['action'] ?? '';

// --- LOGIN HANDLER ---
if ($action === 'login') {
    $username = $_POST['username'];
    $password = $_POST['password'];

    // Secure query to check user credentials
    $stmt = $conn->prepare("SELECT id, username, role, class_group, year_level, address, hobbies FROM users WHERE username = ? AND password = ?");
    $stmt->bind_param("ss", $username, $password);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $user = $result->fetch_assoc();
        echo json_encode(['status' => 'success', 'user' => $user]);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Invalid credentials']);
    }
} 

// --- SIGNUP HANDLER ---
elseif ($action === 'signup') {
    $username = $_POST['username'];
    $password = $_POST['password'];
    $email = $_POST['username'] . "@placeholder.com"; // Basic email gen
    $role = $_POST['role'];
    $address = $_POST['address'];
    
    // Default values for student logic
    $class_group = $_POST['class_group'] ?? '1A';
    $year = $_POST['year'] ?? 1;
    $hobbies = $_POST['hobbies'] ?? '';

    $stmt = $conn->prepare("INSERT INTO users (username, email, password, role, address, class_group, year_level, hobbies) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("ssssssis", $username, $email, $password, $role, $address, $class_group, $year, $hobbies);

    if ($stmt->execute()) {
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error', 'message' => $stmt->error]);
    }
} 

// --- GET TIMETABLE HANDLER ---
elseif ($action === 'get_timetable') {
    $class_group = $_GET['class_group'];
    
    // Fetch timetable sorted by Day and Time
    $stmt = $conn->prepare("SELECT * FROM timetable WHERE class_group = ? ORDER BY FIELD(day_name, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'), start_time");
    $stmt->bind_param("s", $class_group);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $timetable = [];
    while($row = $result->fetch_assoc()) {
        $timetable[] = $row;
    }
    echo json_encode(['status' => 'success', 'data' => $timetable]);
}

// --- UPDATE HOBBIES HANDLER ---
elseif ($action === 'update_hobbies') {
    $user_id = $_POST['user_id'];
    $hobbies = $_POST['hobbies'];
    
    $stmt = $conn->prepare("UPDATE users SET hobbies = ? WHERE id = ?");
    $stmt->bind_param("si", $hobbies, $user_id);
    
    if($stmt->execute()) {
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error']);
    }
}
// --- UPDATE CLASS HANDLER ---
elseif ($action === 'update_class') {
    $user_id = $_POST['user_id'];
    $class_group = $_POST['class_group'];
    
    $stmt = $conn->prepare("UPDATE users SET class_group = ? WHERE id = ?");
    $stmt->bind_param("si", $class_group, $user_id);
    
    if($stmt->execute()) {
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error', 'message' => $conn->error]);
    }
}

$conn->close();
?>T['password'];

    // Secure query to check user credentials
    $stmt = $conn->prepare("SELECT id, username, role, class_group, year_level, address, hobbies FROM users WHERE username = ? AND password = ?");
    $stmt->bind_param("ss", $username, $password);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $user = $result->fetch_assoc();
        echo json_encode(['status' => 'success', 'user' => $user]);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Invalid credentials']);
    }
} 

// --- SIGNUP HANDLER ---
elseif ($action === 'signup') {
    $username = $_POST['username'];
    $password = $_POST['password'];
    $email = $_POST['username'] . "@placeholder.com"; // Basic email gen
    $role = $_POST['role'];
    $address = $_POST['address'];
    
    // Default values for student logic
    $class_group = $_POST['class_group'] ?? '1A';
    $year = $_POST['year'] ?? 1;
    $hobbies = $_POST['hobbies'] ?? '';

    $stmt = $conn->prepare("INSERT INTO users (username, email, password, role, address, class_group, year_level, hobbies) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("ssssssis", $username, $email, $password, $role, $address, $class_group, $year, $hobbies);

    if ($stmt->execute()) {
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error', 'message' => $stmt->error]);
    }
} 

// --- GET TIMETABLE HANDLER ---
elseif ($action === 'get_timetable') {
    $class_group = $_GET['class_group'];
    
    // Fetch timetable sorted by Day and Time
    $stmt = $conn->prepare("SELECT * FROM timetable WHERE class_group = ? ORDER BY FIELD(day_name, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'), start_time");
    $stmt->bind_param("s", $class_group);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $timetable = [];
    while($row = $result->fetch_assoc()) {
        $timetable[] = $row;
    }
    echo json_encode(['status' => 'success', 'data' => $timetable]);
}

// --- UPDATE HOBBIES HANDLER ---
elseif ($action === 'update_hobbies') {
    $user_id = $_POST['user_id'];
    $hobbies = $_POST['hobbies'];
    
    $stmt = $conn->prepare("UPDATE users SET hobbies = ? WHERE id = ?");
    $stmt->bind_param("si", $hobbies, $user_id);
    
    if($stmt->execute()) {
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error']);
    }
}

$conn->close();
?>