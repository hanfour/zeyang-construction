<?php
// upload-image.php - 真實的圖片上傳處理
// 將這個檔案放在 /public_html/zeyanggroup/api/ 目錄

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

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
$projectId = $_POST['project_id'] ?? 'general';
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
// 使用簡化的目錄名稱，去除 UUID 中的連字號
$safeProjectId = str_replace('-', '', substr($projectId, 0, 8));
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

// 生成相對路徑（從網站根目錄）- 注意不要重複 /uploads/
$relativePath = '/uploads/projects/' . $safeProjectId . '/' . $uniqueName;

// 返回成功響應
echo json_encode([
    'success' => true,
    'data' => [
        'file_path' => $relativePath,
        'file_name' => $file['name'],
        'mime_type' => $mimeType,
        'size' => $file['size'],
        'type' => $imageType,
        'message' => 'File uploaded successfully'
    ]
]);
?>