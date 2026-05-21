<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

$action = $_GET['action'] ?? '';

/* ── GET leaderboard ── */
if ($action === 'leaderboard') {
    $stmt = $pdo->query("
        SELECT
            s.id,
            s.first_name,
            s.last_name,
            s.course,
            s.year_level,
            s.points,
            COUNT(r.sit_id)                          AS sitin_count,
            SUM(
                CASE
                    WHEN r.date_out IS NOT NULL
                    THEN TIMESTAMPDIFF(MINUTE, r.date_in, r.date_out)
                    ELSE 0
                END
            )                                         AS total_minutes
        FROM students s
        LEFT JOIN sitin_records r ON s.id = r.student_id
        GROUP BY s.id, s.first_name, s.last_name, s.course, s.year_level, s.points
        ORDER BY s.points DESC, sitin_count DESC
        LIMIT 50
    ");
    echo json_encode(['leaderboard' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    exit;
}

/* ── GET recent log ── */
if ($action === 'recentLog') {
    $stmt = $pdo->query("SELECT * FROM points_log ORDER BY awarded_at DESC LIMIT 30");
    echo json_encode(['log' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    exit;
}

/* ── GET analytics ── */
if ($action === 'analytics') {
    $from = $_GET['from'] ?? '';
    $to   = $_GET['to']   ?? '';

    // Build date filter
    $dateFilter = '';
    $params     = [];
    if ($from && $to) {
        $dateFilter = "AND date_in BETWEEN ? AND ?";
        $params     = [$from . ' 00:00:00', $to . ' 23:59:59'];
    } elseif ($from) {
        $dateFilter = "AND date_in >= ?";
        $params     = [$from . ' 00:00:00'];
    } elseif ($to) {
        $dateFilter = "AND date_in <= ?";
        $params     = [$to . ' 23:59:59'];
    }

    // By lab
    $s = $pdo->prepare("SELECT lab, COUNT(*) AS count FROM sitin_records WHERE 1=1 $dateFilter GROUP BY lab ORDER BY count DESC");
    $s->execute($params);
    $byLab = $s->fetchAll(PDO::FETCH_ASSOC);

    // By course
    $s = $pdo->prepare("SELECT st.course, COUNT(r.sit_id) AS count FROM sitin_records r JOIN students st ON r.student_id = st.id WHERE 1=1 $dateFilter GROUP BY st.course ORDER BY count DESC");
    $s->execute($params);
    $byCourse = $s->fetchAll(PDO::FETCH_ASSOC);

    // By date (last 30 days if no filter)
    if (!$from && !$to) {
        $s = $pdo->prepare("SELECT DATE(date_in) AS date, COUNT(*) AS count FROM sitin_records WHERE date_in >= DATE_SUB(NOW(), INTERVAL 30 DAY) GROUP BY DATE(date_in) ORDER BY date ASC");
        $s->execute();
    } else {
        $s = $pdo->prepare("SELECT DATE(date_in) AS date, COUNT(*) AS count FROM sitin_records WHERE 1=1 $dateFilter GROUP BY DATE(date_in) ORDER BY date ASC");
        $s->execute($params);
    }
    $byDate = $s->fetchAll(PDO::FETCH_ASSOC);

    // By hour of day
    $s = $pdo->prepare("SELECT HOUR(date_in) AS hour, COUNT(*) AS count FROM sitin_records WHERE 1=1 $dateFilter GROUP BY HOUR(date_in) ORDER BY hour ASC");
    $s->execute($params);
    $byHour = $s->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'by_lab'    => $byLab,
        'by_course' => $byCourse,
        'by_date'   => $byDate,
        'by_hour'   => $byHour,
    ]);
    exit;
}

/* ── POST actions ── */
$data   = json_decode(file_get_contents('php://input'), true);
$action = $data['action'] ?? '';

/* Assign points */
if ($action === 'assignPoints') {
    $student_id = $data['student_id'] ?? '';
    $points     = intval($data['points'] ?? 0);
    $reason     = $data['reason'] ?? 'Admin award';

    if (!$student_id) {
        echo json_encode(['success' => false, 'message' => 'Student ID required.']);
        exit;
    }

    $stmt = $pdo->prepare("UPDATE students SET points = points + ? WHERE id = ?");
    $stmt->execute([$points, $student_id]);

    // Log it
    $log = $pdo->prepare("INSERT INTO points_log (student_id, points, reason) VALUES (?, ?, ?)");
    $log->execute([$student_id, $points, $reason]);

    echo json_encode(['success' => true, 'message' => "Added {$points} pts to {$student_id}."]);
    exit;
}

/* Set points (override) */
if ($action === 'setPoints') {
    $student_id = $data['student_id'] ?? '';
    $points     = intval($data['points'] ?? 0);
    $reason     = $data['reason'] ?? 'Admin set';

    if (!$student_id) {
        echo json_encode(['success' => false, 'message' => 'Student ID required.']);
        exit;
    }

    $stmt = $pdo->prepare("UPDATE students SET points = ? WHERE id = ?");
    $stmt->execute([$points, $student_id]);

    $log = $pdo->prepare("INSERT INTO points_log (student_id, points, reason) VALUES (?, ?, ?)");
    $log->execute([$student_id, $points, $reason]);

    echo json_encode(['success' => true, 'message' => "Points set to {$points} for {$student_id}."]);
    exit;
}

/* Get points log for one student */
if ($action === 'getLog') {
    $student_id = $data['student_id'] ?? '';
    $stmt = $pdo->prepare("SELECT * FROM points_log WHERE student_id = ? ORDER BY awarded_at DESC LIMIT 20");
    $stmt->execute([$student_id]);
    echo json_encode(['log' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    exit;
}
?>