# PHP 圖片上傳設定指南

## 檔案部署

1. 將 `cpanel/upload-image.php` 上傳到伺服器的 `/public_html/api/` 目錄
2. 確保檔案路徑為：`/public_html/api/upload-image.php`
3. 設定檔案權限為 644：`chmod 644 upload-image.php`

## 目錄結構

確保以下目錄存在並有正確權限：

```
/public_html/
├── api/
│   └── upload-image.php
└── uploads/
    └── projects/
```

設定上傳目錄權限：
```bash
chmod 755 /public_html/uploads
chmod 755 /public_html/uploads/projects
```

## 測試端點

### 使用 curl 測試
```bash
curl -X POST https://zeyanggroup.com.tw/api/upload-image.php \
  -F "image=@test.jpg" \
  -F "project_id=test-project" \
  -F "type=gallery"
```

### 使用 Node.js 後端代理

Node.js 後端會自動將上傳請求代理到 PHP：

1. 前端上傳到：`https://zeyanggroup.com.tw/api/upload/image`
2. Node.js 接收檔案並轉發到：`https://zeyanggroup.com.tw/api/upload-image.php`
3. PHP 處理上傳並返回結果

## 配置選項

### 環境變數（在 Node.js 後端）

在 `.env` 檔案中設定：
```env
PHP_UPLOAD_URL=https://zeyanggroup.com.tw/api/upload-image.php
```

### 直接使用 PHP 端點

前端也可以直接上傳到 PHP：
```javascript
const formData = new FormData();
formData.append('image', file);
formData.append('project_id', projectId);
formData.append('type', 'gallery');

fetch('https://zeyanggroup.com.tw/api/upload-image.php', {
  method: 'POST',
  body: formData
})
.then(response => response.json())
.then(data => console.log(data));
```

## 故障排除

### 常見問題

1. **404 錯誤**
   - 確認檔案路徑正確：`/public_html/api/upload-image.php`
   - 檢查 .htaccess 設定

2. **權限錯誤**
   - 確認上傳目錄可寫入：`chmod 755 /public_html/uploads/projects`
   - 確認 PHP 有寫入權限

3. **檔案大小限制**
   - 檢查 PHP 設定：
     - `upload_max_filesize`
     - `post_max_size`
     - `max_execution_time`

4. **CORS 錯誤**
   - PHP 檔案已包含 CORS headers
   - 確認前端域名正確

## 安全建議

1. 限制上傳檔案類型（已實作）
2. 限制檔案大小（已實作）
3. 使用唯一檔名（已實作）
4. 考慮添加認證機制（可選）

## 維護

定期清理舊的或未使用的圖片：
```bash
find /public_html/uploads/projects -type f -mtime +30 -delete
```

## 監控

查看上傳日誌：
```bash
tail -f /var/log/apache2/error.log
tail -f /var/log/apache2/access.log
```