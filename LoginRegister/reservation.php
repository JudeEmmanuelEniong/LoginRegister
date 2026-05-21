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

/* ── GET computer availability for a specific lab ── */
if ($action === 'getAvailability') {
    $lab  = $_GET['lab']  ?? '';
    $date = $_GET['date'] ?? date('Y-m-d');

    if (!$lab) {
        echo json_encode(['occupied' => [], 'reserved' => []]);
        exit;
    }

    // PCs occupied by active sit-in records in this lab today
    $s = $pdo->prepare("
        SELECT CAST(pc_number AS UNSIGNED) AS pc
        FROM sitin_records
        WHERE lab = ? AND DATE(date_in) = ? AND status = 'Active' AND pc_number IS NOT NULL
    ");
    $s->execute([$lab, $date]);
    $occupied = array_column($s->fetchAll(PDO::FETCH_ASSOC), 'pc');

    // PCs reserved (Pending or Approved) for that lab on that date
    $s = $pdo->prepare("
        SELECT CAST(pc_number AS UNSIGNED) AS pc
        FROM reservations
        WHERE lab = ? AND date = ? AND status IN ('Pending','Approved') AND pc_number IS NOT NULL
    ");
    $s->execute([$lab, $date]);
    $reserved = array_column($s->fetchAll(PDO::FETCH_ASSOC), 'pc');

    echo json_encode(['occupied' => $occupied, 'reserved' => $reserved]);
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
    $pc_number    = $data['pc_number']    ?? null;

    if (!$student_id || !$lab || !$purpose || !$date || !$time) {
        echo json_encode(['success' => false, 'message' => 'All required fields must be filled.']);
        exit;
    }

    // Add pc_number column if it doesn't exist yet (safe migration)
    try {
        $pdo->exec("ALTER TABLE reservations ADD COLUMN pc_number INT DEFAULT NULL");
    } catch (Exception $e) { /* column already exists */ }

    $stmt = $pdo->prepare("INSERT INTO reservations (student_id, student_name, lab, purpose, date, time, notes, pc_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute([$student_id, $student_name, $lab, $purpose, $date, $time, $notes, $pc_number]);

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

/* ══════════════════════════════════════════════════════
   CHECK IN — Convert an Approved reservation into a
   live sitin_record. Called by admin when the student
   physically arrives at the lab.
══════════════════════════════════════════════════════ */
if ($action === 'checkIn') {
    $reservation_id = $data['id'] ?? '';

    if (!$reservation_id) {
        echo json_encode(['success' => false, 'message' => 'Reservation ID is required.']);
        exit;
    }

    // 1. Fetch the reservation
    $resStmt = $pdo->prepare("SELECT * FROM reservations WHERE id = ?");
    $resStmt->execute([$reservation_id]);
    $res = $resStmt->fetch(PDO::FETCH_ASSOC);

    if (!$res) {
        echo json_encode(['success' => false, 'message' => 'Reservation not found.']);
        exit;
    }

    if ($res['status'] !== 'Approved') {
        echo json_encode(['success' => false, 'message' => 'Only Approved reservations can be checked in.']);
        exit;
    }

    $student_id = $res['student_id'];

    // 2. Fetch student info
    $stuStmt = $pdo->prepare("SELECT * FROM students WHERE id = ?");
    $stuStmt->execute([$student_id]);
    $student = $stuStmt->fetch(PDO::FETCH_ASSOC);

    if (!$student) {
        echo json_encode(['success' => false, 'message' => 'Student not found.']);
        exit;
    }

    if ($student['sessions'] <= 0) {
        echo json_encode(['success' => false, 'message' => 'Student has no remaining sessions.']);
        exit;
    }

    // 3. Make sure student is not already sitting in
    $activeStmt = $pdo->prepare("SELECT sit_id FROM sitin_records WHERE student_id = ? AND status = 'Active'");
    $activeStmt->execute([$student_id]);
    if ($activeStmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'Student is already sitting in another lab.']);
        exit;
    }

    // 4. Add pc_number column to sitin_records if it doesn't exist (safe migration)
    try {
        $pdo->exec("ALTER TABLE sitin_records ADD COLUMN pc_number INT DEFAULT NULL");
    } catch (Exception $e) { /* column already exists */ }

    // 5. Insert the sitin_record
    $student_name = $student['last_name'] . ', ' . $student['first_name'];
    $insertStmt = $pdo->prepare("
        INSERT INTO sitin_records (student_id, student_name, purpose, lab, pc_number, session_num)
        VALUES (?, ?, ?, ?, ?, ?)
    ");
    $insertStmt->execute([
        $student_id,
        $student_name,
        $res['purpose'],
        $res['lab'],
        $res['pc_number'],
        $student['sessions']
    ]);

    // 6. Deduct one session from the student
    $pdo->prepare("UPDATE students SET sessions = sessions - 1 WHERE id = ?")->execute([$student_id]);

    // 7. Mark reservation as CheckedIn so it won't appear in the pending list again
    $pdo->prepare("UPDATE reservations SET status = 'CheckedIn' WHERE id = ?")->execute([$reservation_id]);

    echo json_encode([
        'success' => true,
        'message' => "✅ {$student_name} has been checked in to {$res['lab']}!"
    ]);
    exit;
}
?>