# BuildSight 專案結構說明

## 概覽
BuildSight 是澤暘建設的官方網站，包含前端展示網站和後端管理系統。

## 目錄結構

```
BuildSight/
├── frontend/                 # React 前端應用
│   ├── src/
│   │   ├── components/      # React 組件
│   │   ├── pages/          # 頁面組件
│   │   ├── services/       # API 服務
│   │   ├── types/          # TypeScript 類型定義
│   │   └── utils/          # 工具函數
│   ├── public/             # 靜態資源
│   └── dist/               # 建構後的檔案
│
├── backend/                  # Node.js 後端 API
│   ├── config/             # 配置檔案
│   ├── models/             # 資料模型
│   ├── routes/             # API 路由
│   ├── services/           # 業務邏輯服務
│   ├── middleware/         # 中介軟體
│   ├── utils/              # 工具函數
│   └── tests/              # 測試檔案
│
├── cpanel/                   # cPanel 部署相關檔案
│   ├── api/                # PHP API 腳本
│   └── backend/            # 後端部署版本
│
├── database-setup/          # 資料庫設置
│   ├── schema.sql          # 資料庫結構
│   └── *.sql               # 初始化腳本
│
└── database/                # 資料庫遷移和種子檔案
    ├── migrations/         # 資料庫遷移檔案
    └── seeds/              # 測試資料
```

## 技術棧

### 前端
- **React 18** + **TypeScript**
- **Tailwind CSS** - 樣式框架
- **React Router** - 路由管理
- **Axios** - HTTP 客戶端
- **Vite** - 建構工具
- **Vercel** - 部署平台

### 後端
- **Node.js** + **Express**
- **MySQL** - 資料庫
- **JWT** - 身份驗證
- **Multer** - 檔案上傳
- **Jest** - 測試框架

### 部署
- **前端**: Vercel (https://frontend-nmd0lcwi9-hanfours-projects.vercel.app)
- **後端**: cPanel 共享主機
- **資料庫**: MySQL (cPanel)
- **檔案儲存**: cPanel 檔案系統

## 主要功能

1. **公開網站**
   - 首頁展示
   - 專案展示 (開發專區、澤暘作品、熱銷個案)
   - 關於我們
   - 合作夥伴
   - 聯絡表單

2. **管理後台**
   - 專案管理 (CRUD)
   - 圖片上傳與管理
   - 聯絡表單管理  
   - 標籤管理
   - 系統設定

3. **API 功能**
   - RESTful API
   - 身份驗證與授權
   - 檔案上傳處理
   - 資料驗證
   - 錯誤處理

## 開發指南

### 本地開發設置

1. **前端開發**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

2. **後端開發** 
   ```bash
   cd backend
   npm install
   npm run dev
   ```

### 部署流程

1. **前端部署**
   ```bash
   cd frontend
   npm run build
   vercel --prod
   ```

2. **後端部署**
   ```bash
   ./deploy-backend.sh
   # 然後上傳到 cPanel
   ```

## 重要檔案說明

- `frontend/src/services/upload.service.ts` - 圖片上傳服務
- `backend/models/Project.js` - 專案資料模型  
- `cpanel/api/upload-image.php` - 圖片上傳 PHP 腳本
- `backend/routes/projects.js` - 專案 API 路由
- `database-setup/schema.sql` - 完整資料庫結構

## 故障排除

### 常見問題
1. **圖片上傳失敗** - 檢查 PHP 腳本和資料庫欄位匹配
2. **API 連線問題** - 檢查 CORS 設定和環境變數
3. **資料庫連線** - 檢查資料庫憑證和連線設定

### 日誌檢查
- 前端: 瀏覽器開發者工具
- 後端: `backend/logs/` 目錄
- PHP: cPanel 錯誤日誌