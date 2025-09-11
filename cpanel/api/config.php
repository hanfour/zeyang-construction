<?php
// config.php - 資料庫配置檔案
// 請將此檔案放在 /public_html/zeyanggroup/api/ 目錄

// 資料庫配置
define('DB_HOST', 'localhost');
define('DB_NAME', 'comtwmercedes_zeyang');
define('DB_USER', 'comtwmercedes_zeyang');
define('DB_PASSWORD', 'aYI02ooFlK9R');

// 其他配置
define('UPLOAD_BASE_DIR', dirname(dirname(__DIR__)) . '/uploads');
define('MAX_FILE_SIZE', 50 * 1024 * 1024); // 50MB

// 允許的圖片類型
define('ALLOWED_IMAGE_TYPES', [
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/gif',
    'image/webp'
]);

// 取得資料庫連接
function getDBConnection() {
    try {
        $pdo = new PDO(
            "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
            DB_USER,
            DB_PASSWORD,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
        return $pdo;
    } catch (PDOException $e) {
        error_log('Database connection failed: ' . $e->getMessage());
        return null;
    }
}
?>