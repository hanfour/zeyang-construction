<?php
// upload-image-fixed.php - 符合 Project 模型的正確版本
// 使用正確的欄位：project_uuid, image_type, is_active

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// 資料庫配置
$DB_HOST = 'localhost';
$DB_NAME = 'comtwmercedes_zeyang';
$DB_USER = 'comtwmercedes_zeyang';
$DB_PASSWORD = 'aYI02ooFlK9R';

// 設定上傳目錄
$uploadBaseDir = dirname(__DIR__) . '/uploads';
$projectsDir = $uploadBaseDir . '/projects';

// 確保目錄存在
if (!file_exists($uploadBaseDir)) {
    mkdir($uploadBaseDir, 0755, true);
}
if (!file_exists($projectsDir)) {
    mkdir($projectsDir, 0755, true);
}

// 處理 OPTIONS 請求
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// 檢查是否為 POST 請求
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

// 檢查是否有檔案上傳
if (!isset($_FILES['image'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'No file uploaded']);
    exit;
}

$file = $_FILES['image'];
$projectUuid = $_POST['project_id'] ?? 'general';
$imageType = $_POST['type'] ?? 'gallery';

// 檢查錯誤
if ($file['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Upload failed: ' . $file['error']]);
    exit;
}

// 檢查檔案類型
$allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!in_array($mimeType, $allowedTypes)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid file type']);
    exit;
}

// 取得圖片尺寸
$imageInfo = getimagesize($file['tmp_name']);
$width = $imageInfo[0] ?? null;
$height = $imageInfo[1] ?? null;

// 生成唯一檔名
$extension = pathinfo($file['name'], PATHINFO_EXTENSION);
$uniqueName = uniqid('img_') . '_' . time() . '.' . $extension;

// 建立專案目錄（如果需要）
$safeProjectId = str_replace('-', '', substr($projectUuid, 0, 8));
$projectDir = $projectsDir . '/' . $safeProjectId;
if (!file_exists($projectDir)) {
    mkdir($projectDir, 0755, true);
}

// 移動檔案
$targetPath = $projectDir . '/' . $uniqueName;
if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to save file']);
    exit;
}

// 生成相對路徑和URL
$relativePath = '/uploads/projects/' . $safeProjectId . '/' . $uniqueName;
$fullUrl = 'https://zeyanggroup.com.tw' . $relativePath;

// 儲存到資料庫
$dbSaved = false;
$imageId = null;

try {
    // 建立資料庫連接
    $pdo = new PDO(
        "mysql:host=$DB_HOST;dbname=$DB_NAME;charset=utf8mb4",
        $DB_USER,
        $DB_PASSWORD,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
    
    // 查找專案ID (使用UUID查找數字ID)
    $stmt = $pdo->prepare("
        SELECT id 
        FROM projects 
        WHERE uuid = ? 
        LIMIT 1
    ");
    $stmt->execute([$projectUuid]);
    $projectResult = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$projectResult) {
        throw new Exception("Project not found: $projectUuid");
    }
    
    $projectId = $projectResult['id'];
    
    // 取得當前最大的 display_order (使用 snake_case)
    $stmt = $pdo->prepare("
        SELECT COALESCE(MAX(display_order), 0) + 1 as next_order 
        FROM project_images 
        WHERE project_id = ?
    ");
    $stmt->execute([$projectId]);
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    $displayOrder = $result['next_order'] ?? 1;
    
    // 如果是主圖，先將其他圖片的 is_main 設為 0
    if ($imageType === 'main') {
        $stmt = $pdo->prepare("
            UPDATE project_images 
            SET is_main = 0 
            WHERE project_id = ?
        ");
        $stmt->execute([$projectId]);
    }
    
    // 插入圖片記錄 - 使用 snake_case 欄位名稱
    $sql = "INSERT INTO project_images (
        project_id,
        filename,
        original_name,
        path,
        url,
        mime_type,
        size,
        is_main,
        display_order,
        created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())";
    
    $stmt = $pdo->prepare($sql);
    $isMain = ($imageType === 'main') ? 1 : 0;
    $relativePath = '/uploads/projects/' . $safeProjectId . '/' . $uniqueName;
    
    // 執行插入
    $stmt->execute([
        $projectId,             // project_id (數字ID)
        $uniqueName,            // filename
        $file['name'],          // original_name (使用 snake_case)
        $relativePath,          // path (相對路徑)
        $fullUrl,               // url (完整URL)
        $mimeType,              // mime_type (使用 snake_case)
        $file['size'],          // size
        $isMain,                // is_main (使用 snake_case)
        $displayOrder           // display_order (使用 snake_case)
    ]);
    
    $imageId = $pdo->lastInsertId();
    $dbSaved = true;
    
} catch (Exception $e) {
    error_log("Database error in upload-image-fixed.php: " . $e->getMessage());
    $dbError = $e->getMessage();
}

// 返回成功響應
$response = [
    'success' => true,
    'data' => [
        'id' => $imageId ? "img-$imageId" : "img-" . time(),
        'file_path' => $fullUrl,
        'file_name' => $file['name'],
        'mime_type' => $mimeType,
        'size' => $file['size'],
        'type' => $imageType,
        'message' => $dbSaved ? 'Image uploaded successfully' : 'File uploaded but database save failed'
    ]
];

if (!$dbSaved && isset($dbError)) {
    $response['data']['error'] = $dbError;
}

echo json_encode($response);
?>