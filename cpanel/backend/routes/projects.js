const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Helper function to format project with images
async function formatProjectWithImages(project) {
  try {
    // 獲取專案圖片
    const [images] = await db.execute(
      'SELECT * FROM project_images WHERE project_id = ? ORDER BY display_order, id',
      [project.id]
    );
    
    // 找主圖
    const mainImage = images.find(img => img.type === 'main') || images[0] || null;
    
    // 格式化為前端需要的結構
    return {
      ...project,
      title: project.name || project.title,  // Ensure title field exists
      image_count: images.length,  // Add image count
      main_image: mainImage ? {
        id: `img-${mainImage.id}`,
        file_path: mainImage.file_path,
        file_name: mainImage.file_name,
        mime_type: mainImage.mime_type,
        size: mainImage.size || 0,
        type: mainImage.type,
        created_at: mainImage.created_at,
        updated_at: mainImage.updated_at
      } : {
        // 預設圖片
        id: 'img-default',
        file_path: project.image_url || `/images/project/${project.slug || 'default'}.webp`,
        file_name: 'default.webp',
        mime_type: 'image/webp',
        size: 0,
        type: 'main',
        created_at: project.created_at,
        updated_at: project.updated_at
      },
      images: images.filter(img => img.type !== 'main').map(img => ({
        id: `img-${img.id}`,
        file_path: img.file_path,
        file_name: img.file_name,
        mime_type: img.mime_type,
        size: img.size || 0,
        type: img.type,
        created_at: img.created_at,
        updated_at: img.updated_at
      })),
      tags: [] // TODO: 實作標籤關聯
    };
  } catch (error) {
    console.error('Error formatting project:', error);
    // 返回基本結構
    return {
      ...project,
      title: project.name || project.title,  // Ensure title field exists
      image_count: 0,  // No images
      main_image: {
        id: 'img-default',
        file_path: project.image_url || `/images/project/default.webp`,
        file_name: 'default.webp',
        mime_type: 'image/webp',
        size: 0,
        type: 'main',
        created_at: project.created_at,
        updated_at: project.updated_at
      },
      images: [],
      tags: []
    };
  }
}

// Get all projects
router.get('/', async (req, res) => {
  try {
    // 支援分頁和篩選
    const { display_page, is_featured, page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    let countQuery = 'SELECT COUNT(*) as total FROM projects WHERE is_active = 1';
    let query = 'SELECT * FROM projects WHERE is_active = 1';
    let params = [];
    let countParams = [];
    
    if (display_page) {
      query += ' AND display_page = ?';
      countQuery += ' AND display_page = ?';
      params.push(display_page);
      countParams.push(display_page);
    }
    
    if (is_featured !== undefined) {
      query += ' AND is_featured = ?';
      countQuery += ' AND is_featured = ?';
      params.push(is_featured === 'true' || is_featured === true ? 1 : 0);
      countParams.push(is_featured === 'true' || is_featured === true ? 1 : 0);
    }
    
    query += ' ORDER BY display_order, created_at DESC';
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);
    
    let rows, total = 0;
    try {
      // Get total count
      const [[{ total: totalCount }]] = await db.execute(countQuery, countParams);
      total = totalCount;
      
      // Get paginated results
      [rows] = await db.execute(query, params);
    } catch (err) {
      // 如果欄位不存在，使用簡化查詢
      console.log('Standard query failed, trying simplified:', err.message);
      const [[{ total: totalCount }]] = await db.execute('SELECT COUNT(*) as total FROM projects WHERE is_active = 1');
      total = totalCount;
      
      query = 'SELECT * FROM projects WHERE is_active = 1 ORDER BY created_at DESC LIMIT ? OFFSET ?';
      [rows] = await db.execute(query, [parseInt(limit), offset]);
    }
    
    // 格式化每個專案（添加圖片資訊）
    const formattedProjects = await Promise.all(
      rows.map(project => formatProjectWithImages(project))
    );
    
    res.json({
      success: true,
      data: {
        projects: formattedProjects,
        pagination: {
          total: total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Projects query error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch projects',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get featured projects
router.get('/featured', async (req, res) => {
  try {
    // 支援所有 display_page 的精選專案，包括熱銷個案
    let query = "SELECT * FROM projects WHERE is_featured = 1 AND is_active = 1 LIMIT 3";
    let rows;
    
    try {
      [rows] = await db.execute(query);
    } catch (err) {
      // 如果 display_page 欄位不存在
      console.log('Featured query failed, trying simplified:', err.message);
      query = 'SELECT * FROM projects WHERE is_featured = 1 AND is_active = 1 LIMIT 3';
      [rows] = await db.execute(query);
    }
    
    // 格式化每個專案
    const formattedProjects = await Promise.all(
      rows.map(project => formatProjectWithImages(project))
    );
    
    res.json({
      success: true,
      data: {
        projects: formattedProjects,
        pagination: {
          total: formattedProjects.length,
          page: 1,
          limit: 3,
          pages: 1
        }
      }
    });
  } catch (error) {
    console.error('Featured projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch featured projects'
    });
  }
});

// Get project by slug (must be before /:id to avoid conflicts)
router.get('/slug/:slug', async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM projects WHERE (slug = ? OR uuid = ?) AND is_active = 1',
      [req.params.slug, req.params.slug]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    // 格式化專案（包含圖片）
    const formattedProject = await formatProjectWithImages(rows[0]);
    
    res.json({
      success: true,
      data: {
        project: formattedProject
      }
    });
  } catch (error) {
    console.error('Get project by slug error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch project'
    });
  }
});

// Get single project by ID or UUID
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM projects WHERE (id = ? OR uuid = ? OR slug = ?) AND is_active = 1',
      [req.params.id, req.params.id, req.params.id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    // 格式化專案（包含圖片）
    const formattedProject = await formatProjectWithImages(rows[0]);
    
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
      message: 'Failed to fetch project'
    });
  }
});

module.exports = router;