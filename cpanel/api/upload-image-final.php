<?php
// upload-image-final.php - 最終版本，自動檢測表結構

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

// 生成完整URL路徑
$fullUrl = 'https://zeyanggroup.com.tw/uploads/projects/' . $safeProjectId . '/' . $uniqueName;
$relativePath = '/uploads/projects/' . $safeProjectId . '/' . $uniqueName;

// 儲存到資料庫
$dbSaved = false;
$imageId = null;
$dbError = null;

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
    
    // 檢查表結構 - 自動偵測欄位名稱
    $stmt = $pdo->prepare("DESCRIBE project_images");
    $stmt->execute();
    $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);
    
    // 根據實際欄位名稱決定使用 camelCase 還是 snake_case
    $useCamelCase = in_array('displayOrder', $columns);
    $useSnakeCase = in_array('display_order', $columns);
    
    if ($useCamelCase) {
        // 使用 camelCase 欄位名稱 (如 schema.sql)
        $displayOrderField = 'displayOrder';
        $originalNameField = 'originalName';
        $mimeTypeField = 'mimeType';
        $isMainField = 'isMain';
        
        $sql = "INSERT INTO project_images (
            project_id,
            filename,
            originalName,
            path,
            url,
            mimeType,
            size,
            isMain,
            displayOrder,
            created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())";
        
    } else {
        // 使用 snake_case 欄位名稱
        $displayOrderField = 'display_order';
        $originalNameField = 'original_name';
        $mimeTypeField = 'mime_type';
        $isMainField = 'is_main';
        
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
    }
    
    // 取得當前最大的 display_order
    $stmt = $pdo->prepare("
        SELECT COALESCE(MAX($displayOrderField), 0) + 1 as next_order 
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
            SET $isMainField = 0 
            WHERE project_id = ?
        ");
        $stmt->execute([$projectId]);
    }
    
    // 執行插入
    $stmt = $pdo->prepare($sql);
    $isMain = ($imageType === 'main') ? 1 : 0;
    
    $stmt->execute([
        $projectId,             // project_id (數字ID)
        $uniqueName,            // filename
        $file['name'],          // originalName or original_name
        $relativePath,          // path (相對路徑)
        $fullUrl,               // url (完整URL)
        $mimeType,              // mimeType or mime_type
        $file['size'],          // size
        $isMain,                // isMain or is_main (0或1)
        $displayOrder           // displayOrder or display_order
    ]);
    
    $imageId = $pdo->lastInsertId();
    $dbSaved = true;
    
} catch (Exception $e) {
    error_log("Database error in upload-image-final.php: " . $e->getMessage());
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

if (!$dbSaved && $dbError) {
    $response['data']['error'] = $dbError;
}

echo json_encode($response);
?>