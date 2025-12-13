<?php
$servername = "localhost";
$username = "root"; // Change this if your DB user is different
$password = "";     // Change this if your DB password is different
$dbname = "hide_smartgrid";

// Create connection
$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}
?>