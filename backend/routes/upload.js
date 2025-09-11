const express = require('express');
const router = express.Router();
const axios = require('axios');
const FormData = require('form-data');
const multer = require('multer');
const { authenticate } = require('../middleware/auth');

// 使用 memory storage 暫存檔案
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

// PHP 上傳端點 URL
const PHP_UPLOAD_URL = process.env.PHP_UPLOAD_URL || 'https://zeyanggroup.com.tw/api/upload-image.php';

// 圖片上傳端點 - 代理到 PHP
router.post('/image', 
  // authenticate, // 如果需要認證可以啟用
  upload.single('image'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      // 建立 FormData 轉發到 PHP
      const formData = new FormData();
      formData.append('image', req.file.buffer, {
        filename: req.file.originalname,
        contentType: req.file.mimetype
      });
      
      // 添加其他參數
      if (req.body.project_id) {
        formData.append('project_id', req.body.project_id);
      }
      if (req.body.type) {
        formData.append('type', req.body.type);
      }

      // 發送請求到 PHP 端點
      const response = await axios.post(PHP_UPLOAD_URL, formData, {
        headers: {
          ...formData.getHeaders()
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      });

      // 返回 PHP 的響應
      res.json(response.data);
      
    } catch (error) {
      console.error('Upload proxy error:', error.message);
      
      if (error.response) {
        // PHP 端點返回錯誤
        res.status(error.response.status).json(error.response.data);
      } else {
        // 網路或其他錯誤
        res.status(500).json({
          success: false,
          message: 'Failed to upload image',
          error: error.message
        });
      }
    }
  }
);

// 多檔案上傳端點 - 代理到 PHP
router.post('/images',
  // authenticate, // 如果需要認證可以啟用
  upload.array('images', 20),
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No files uploaded'
        });
      }

      const uploadedFiles = [];
      
      // 逐一上傳每個檔案到 PHP
      for (const file of req.files) {
        try {
          const formData = new FormData();
          formData.append('image', file.buffer, {
            filename: file.originalname,
            contentType: file.mimetype
          });
          
          if (req.body.project_id) {
            formData.append('project_id', req.body.project_id);
          }
          if (req.body.type) {
            formData.append('type', req.body.type);
          }

          const response = await axios.post(PHP_UPLOAD_URL, formData, {
            headers: {
              ...formData.getHeaders()
            },
            maxContentLength: Infinity,
            maxBodyLength: Infinity
          });

          if (response.data.success) {
            uploadedFiles.push(response.data.data);
          }
        } catch (uploadError) {
          console.error('Failed to upload file:', file.originalname, uploadError.message);
        }
      }
      
      res.json({
        success: true,
        data: {
          files: uploadedFiles,
          message: `${uploadedFiles.length} files uploaded successfully`
        }
      });
      
    } catch (error) {
      console.error('Multiple upload error:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to upload images',
        error: error.message
      });
    }
  }
);

// 直接使用 PHP 端點（適用於前端直接呼叫）
router.get('/php-endpoint', (req, res) => {
  res.json({
    success: true,
    endpoint: PHP_UPLOAD_URL,
    message: 'Use this endpoint for direct PHP upload'
  });
});

module.exports = router;