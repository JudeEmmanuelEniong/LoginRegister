<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

$data = json_decode(file_get_contents('php://input'), true);

$id      = $data['id'] ?? '';
$email   = $data['email'] ?? '';
$address = $data['address'] ?? '';
$password= $data['password'] ?? '';
$first   = $data['first'] ?? '';
$last    = $data['last'] ?? '';
$middle  = $data['middle'] ?? '';
$course  = $data['course'] ?? '';
$level   = $data['level'] ?? '';

if (!$id) {
    echo json_encode(['success' => false, 'message' => 'Invalid request.']);
    exit;
}

try {
    if ($password) {
        $hashed = password_hash($password, PASSWORD_DEFAULT);
        $sql = "UPDATE students SET email=?, address=?, password=?, first_name=?, last_name=?, middle_name=?, course=?, year_level=? WHERE id=?";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$email, $address, $hashed, $first, $last, $middle, $course, $level, $id]);
    } else {
        $sql = "UPDATE students SET email=?, address=?, first_name=?, last_name=?, middle_name=?, course=?, year_level=? WHERE id=?";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$email, $address, $first, $last, $middle, $course, $level, $id]);
    }

    echo json_encode(['success' => true, 'message' => 'Profile updated!']);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
}
?>