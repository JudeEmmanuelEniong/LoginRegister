<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once 'config.php';

$student_id = $_POST['student_id'] ?? '';

if (!$student_id) {
    echo json_encode(['success' => false, 'message' => 'Invalid request.']);
    exit;
}

if (!isset($_FILES['profile_pic'])) {
    echo json_encode(['success' => false, 'message' => 'No file uploaded.']);
    exit;
}

$file    = $_FILES['profile_pic'];
$ext     = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$allowed = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

if (!in_array($ext, $allowed)) {
    echo json_encode(['success' => false, 'message' => 'Invalid file type. Use JPG, PNG, or GIF.']);
    exit;
}

$uploadDir = 'uploads/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0777, true);
}

// Delete old profile pics for this student
foreach (glob($uploadDir . 'profile_' . $student_id . '.*') as $oldFile) {
    unlink($oldFile);
}

$filename = 'profile_' . $student_id . '.' . $ext;

if (move_uploaded_file($file['tmp_name'], $uploadDir . $filename)) {
    $stmt = $pdo->prepare("UPDATE students SET profile_pic = ? WHERE id = ?");
    $stmt->execute([$filename, $student_id]);
    echo json_encode(['success' => true, 'filename' => $filename]);
} else {
    echo json_encode(['success' => false, 'message' => 'Upload failed. Check folder permissions.']);
}
?>