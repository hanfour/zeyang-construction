require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// Trust proxy - REQUIRED for CloudLinux
app.set('trust proxy', true);

// Middleware
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files from root directory
app.use(express.static(path.join(__dirname, '..')));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'production'
  });
});

// GET single project - 符合實際資料庫結構
app.get('/api/projects/:id', async (req, res) => {
  try {
    const db = require('./config/database');
    const projectId = req.params.id;
    
    // Get project by UUID, slug, or ID
    const [projects] = await db.execute(
      'SELECT * FROM projects WHERE (uuid = ? OR slug = ? OR id = ?) AND is_active = 1',
      [projectId, projectId, projectId]
    );
    
    if (projects.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    const project = projects[0];
    
    // Get images - 使用正確的 snake_case 欄位
    const [images] = await db.execute(
      'SELECT * FROM project_images WHERE project_id = ? ORDER BY display_order, id',
      [project.id]
    );
    
    // Find main image - 使用 type = 'main' 而非 is_main
    const mainImage = images.find(img => img.type === 'main') || images[0] || null;
    
    // Parse custom_fields
    let customFields = [];
    if (project.custom_fields) {
      try {
        customFields = JSON.parse(project.custom_fields);
      } catch (e) {
        customFields = [];
      }
    }
    
    const formattedProject = {
      ...project,
      custom_fields: customFields,
      main_image: mainImage ? {
        id: mainImage.id,
        file_path: mainImage.file_path,
        file_name: mainImage.file_name,
        mime_type: mainImage.mime_type,
        size: mainImage.size,
        type: mainImage.type,
        display_order: mainImage.display_order,
        created_at: mainImage.created_at
      } : {
        // Default main image
        id: 'img-default',
        file_path: `https://zeyanggroup.com.tw/images/project/${project.slug || 'default'}.webp`,
        file_name: `${project.slug || 'default'}.webp`,
        mime_type: 'image/webp',
        size: 395700,
        type: 'main',
        created_at: project.created_at
      },
      images: images.filter(img => img.type !== 'main').map(img => ({
        id: img.id,
        file_path: img.file_path,
        file_name: img.file_name,
        mime_type: img.mime_type,
        size: img.size,
        type: img.type,
        display_order: img.display_order,
        created_at: img.created_at
      })),
      tags: []
    };
    
    res.json({
      success: true,
      data: {
        project: formattedProject
      }
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch project',
      error: error.message
    });
  }
});

// GET projects list
app.get('/api/projects', async (req, res) => {
  try {
    const db = require('./config/database');
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    
    // Build WHERE clause
    const conditions = ['p.is_active = 1'];
    const params = [];
    
    if (req.query.category) {
      conditions.push('p.category = ?');
      params.push(req.query.category);
    }
    
    if (req.query.status) {
      conditions.push('p.status = ?');
      params.push(req.query.status);
    }
    
    if (req.query.display_page) {
      conditions.push('p.display_page = ?');
      params.push(req.query.display_page);
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    // Get total count
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM projects p ${whereClause}`,
      params
    );
    const total = countResult[0].total;
    
    // Get projects
    const orderBy = req.query.orderBy || 'created_at';
    const orderDir = req.query.orderDir || 'DESC';
    
    const [projects] = await db.execute(
      `SELECT p.* FROM projects p 
       ${whereClause}
       ORDER BY p.${orderBy} ${orderDir}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    
    // Format projects with images
    const formattedProjects = await Promise.all(projects.map(async (project) => {
      // Get images - 使用正確的欄位名稱
      const [projectImages] = await db.execute(
        'SELECT * FROM project_images WHERE project_id = ? ORDER BY display_order, id',
        [project.id]
      );
      
      let images = [];
      let mainImage = null;
      
      if (projectImages.length > 0) {
        // 使用 type = 'main' 判斷主圖
        mainImage = projectImages.find(img => img.type === 'main') || projectImages[0];
        images = projectImages.filter(img => img.type !== 'main');
      }
      
      // Parse custom_fields
      let customFields = [];
      if (project.custom_fields) {
        try {
          customFields = JSON.parse(project.custom_fields);
        } catch (e) {
          customFields = [];
        }
      }
      
      return {
        ...project,
        custom_fields: customFields,
        main_image: mainImage ? {
          id: mainImage.id,
          file_path: mainImage.file_path,
          file_name: mainImage.file_name,
          type: mainImage.type
        } : {
          // Default image
          id: `img-${project.id}`,
          file_path: `https://zeyanggroup.com.tw/images/project/${project.slug || 'default'}.webp`,
          file_name: `${project.slug || 'default'}.webp`,
          type: 'main'
        },
        image_count: projectImages.length,
        images: images.slice(0, 3).map(img => ({
          id: img.id,
          file_path: img.file_path,
          file_name: img.file_name,
          type: img.type
        })),
        tags: []
      };
    }));
    
    res.json({
      success: true,
      data: {
        items: formattedProjects,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Projects list error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch projects',
      error: error.message
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Start server
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;