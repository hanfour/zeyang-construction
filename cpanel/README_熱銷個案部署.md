# 熱銷個案功能 - CPanel 部署指南

## 一、資料庫更新

請在 phpMyAdmin 執行以下 SQL：

```sql
-- 更新 display_page 欄位以支援熱銷個案
ALTER TABLE `projects` 
  MODIFY COLUMN `display_page` ENUM('開發專區', '澤暘作品', '熱銷個案') DEFAULT '開發專區';

-- 新增索引（如果尚未存在）
ALTER TABLE `projects` ADD INDEX IF NOT EXISTS `idx_display_page` (`display_page`);
```

## 二、後端已更新檔案

- `/cpanel/backend/routes/projects.js` - 已支援熱銷個案查詢

## 三、測試步驟

### 1. 設定專案為熱銷個案
在 phpMyAdmin 執行：
```sql
UPDATE `projects` 
SET `display_page` = '熱銷個案' 
WHERE `name` = '澤暘松江';  -- 或使用其他專案名稱
```

### 2. 測試 API
```bash
# 獲取熱銷個案列表
curl https://zeyanggroup.com.tw/api/projects?display_page=熱銷個案

# 獲取特定專案（使用 UUID）
curl https://zeyanggroup.com.tw/api/projects/{uuid}
```

## 四、前端路由

新增的前端路由：
- `/hot-projects` - 熱銷個案列表頁
- `/hot-projects/:slug` - 熱銷個案詳情頁

## 五、注意事項

1. **資料庫相容性**：確保 MySQL 版本支援 ENUM 類型（MySQL 5.7+ 都支援）
2. **快取**：如果有使用快取，請清除快取
3. **權限**：確保 Node.js 應用程式有讀取資料庫的權限

## 六、回退方案

如果需要回退：
```sql
-- 恢復原本的 display_page 設定
ALTER TABLE `projects` 
  MODIFY COLUMN `display_page` VARCHAR(50) DEFAULT '澤暘作品';
```

## 完成！

部署完成後，您應該能在管理後台將專案設定為「熱銷個案」，並在前端看到熱銷個案頁面。