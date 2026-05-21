<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

$action = $_GET['action'] ?? '';

if ($action === 'getAll') {
    $stmt = $pdo->query("
        SELECT f.*, s.first_name, s.last_name, s.course
        FROM feedback f
        JOIN students s ON f.student_id = s.id
        ORDER BY f.submitted_at DESC
    ");
    echo json_encode(['feedback' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    exit;
}

$data   = json_decode(file_get_contents('php://input'), true);
$action = $data['action'] ?? '';

if ($action === 'submit') {
    $student_id = $data['student_id'] ?? '';
    $sit_id     = $data['sit_id']     ?? '';
    $rating     = $data['rating']     ?? 0;
    $comment    = $data['comment']    ?? '';

    if (!$student_id || !$sit_id || !$rating || !$comment) {
        echo json_encode(['success' => false, 'message' => 'All fields required.']);
        exit;
    }

    // Check if already submitted feedback for this session
    $check = $pdo->prepare("SELECT id FROM feedback WHERE sit_id = ? AND student_id = ?");
    $check->execute([$sit_id, $student_id]);
    if ($check->fetch()) {
        echo json_encode(['success' => false, 'message' => 'You already submitted feedback for this session.']);
        exit;
    }

    $stmt = $pdo->prepare("INSERT INTO feedback (student_id, sit_id, rating, comment) VALUES (?, ?, ?, ?)");
    $stmt->execute([$student_id, $sit_id, $rating, $comment]);

    echo json_encode(['success' => true, 'message' => 'Feedback submitted!']);
    exit;
}
?>