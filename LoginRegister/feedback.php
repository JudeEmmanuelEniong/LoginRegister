<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

// Auto-create feedback table if it doesn't exist
try {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS feedback (
            id INT AUTO_INCREMENT PRIMARY KEY,
            student_id VARCHAR(50) NOT NULL,
            sit_id INT DEFAULT NULL,
            rating TINYINT NOT NULL,
            comment TEXT NOT NULL,
            submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ");
} catch (Exception $e) { /* table already exists */ }

$action = $_GET['action'] ?? '';

/* ── GET all feedback (admin view) ── */
if ($action === 'getAll') {
    try {
        $stmt = $pdo->query("
            SELECT f.*, s.first_name, s.last_name, s.course
            FROM feedback f
            JOIN students s ON f.student_id = s.id
            ORDER BY f.submitted_at DESC
        ");
        $list = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $avg = count($list) > 0
            ? round(array_sum(array_column($list, 'rating')) / count($list), 1)
            : 0;
        echo json_encode([
            'feedback'       => $list,
            'total'          => count($list),
            'average_rating' => $avg
        ]);
    } catch (Exception $e) {
        echo json_encode(['feedback' => [], 'total' => 0, 'average_rating' => 0]);
    }
    exit;
}

/* ── POST actions ── */
$data   = json_decode(file_get_contents('php://input'), true);
$action = $data['action'] ?? '';

/* ── SUBMIT feedback ── */
if ($action === 'submit') {
    $student_id = trim($data['student_id'] ?? '');
    $sit_id     = intval($data['sit_id']   ?? 0);
    $rating     = intval($data['rating']   ?? 0);
    $comment    = trim($data['comment']    ?? '');

    if (!$student_id) {
        echo json_encode(['success' => false, 'message' => 'Student ID is missing. Please log in again.']);
        exit;
    }
    if ($rating < 1 || $rating > 5) {
        echo json_encode(['success' => false, 'message' => 'Please select a star rating (1-5).']);
        exit;
    }
    if (!$comment) {
        echo json_encode(['success' => false, 'message' => 'Please write a comment.']);
        exit;
    }

    try {
        // Verify student exists
        $checkStudent = $pdo->prepare("SELECT id FROM students WHERE id = ?");
        $checkStudent->execute([$student_id]);
        if (!$checkStudent->fetch()) {
            echo json_encode(['success' => false, 'message' => 'Student not found.']);
            exit;
        }

        // Insert — skip sit_id column entirely if no session selected (foreign key constraint)
        if ($sit_id > 0) {
            $stmt = $pdo->prepare("INSERT INTO feedback (student_id, sit_id, rating, comment) VALUES (?, ?, ?, ?)");
            $stmt->execute([$student_id, $sit_id, $rating, $comment]);
        } else {
            $stmt = $pdo->prepare("INSERT INTO feedback (student_id, rating, comment) VALUES (?, ?, ?)");
            $stmt->execute([$student_id, $rating, $comment]);
        }

        echo json_encode(['success' => true, 'message' => 'Feedback submitted! Thank you.']);
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
    }
    exit;
}

echo json_encode(['success' => false, 'message' => 'Invalid action.']);
?>