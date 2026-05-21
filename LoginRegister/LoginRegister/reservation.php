<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

$action = $_GET['action'] ?? '';

if ($action === 'getAll') {
    $stmt = $pdo->query("SELECT * FROM reservations ORDER BY created_at DESC");
    echo json_encode(['reservations' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    exit;
}

if ($action === 'getByStudent') {
    $id   = $_GET['id'] ?? '';
    $stmt = $pdo->prepare("SELECT * FROM reservations WHERE student_id = ? ORDER BY created_at DESC");
    $stmt->execute([$id]);
    echo json_encode(['reservations' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    exit;
}

$data   = json_decode(file_get_contents('php://input'), true);
$action = $data['action'] ?? '';

if ($action === 'submit') {
    $student_id   = $data['student_id']   ?? '';
    $student_name = $data['student_name'] ?? '';
    $lab          = $data['lab']          ?? '';
    $purpose      = $data['purpose']      ?? '';
    $date         = $data['date']         ?? '';
    $time         = $data['time']         ?? '';
    $notes        = $data['notes']        ?? '';

    if (!$student_id || !$lab || !$purpose || !$date || !$time) {
        echo json_encode(['success' => false, 'message' => 'All required fields must be filled.']);
        exit;
    }

    $stmt = $pdo->prepare("INSERT INTO reservations (student_id, student_name, lab, purpose, date, time, notes) VALUES (?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute([$student_id, $student_name, $lab, $purpose, $date, $time, $notes]);

    echo json_encode(['success' => true, 'message' => 'Reservation submitted!']);
    exit;
}

if ($action === 'approve') {
    $id   = $data['id'] ?? '';
    $stmt = $pdo->prepare("UPDATE reservations SET status = 'Approved' WHERE id = ?");
    $stmt->execute([$id]);
    echo json_encode(['success' => true, 'message' => 'Reservation approved.']);
    exit;
}

if ($action === 'reject') {
    $id   = $data['id'] ?? '';
    $stmt = $pdo->prepare("UPDATE reservations SET status = 'Rejected' WHERE id = ?");
    $stmt->execute([$id]);
    echo json_encode(['success' => true, 'message' => 'Reservation rejected.']);
    exit;
}
?>