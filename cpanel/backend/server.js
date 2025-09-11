require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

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

// Health check endpoint - ALWAYS FIRST
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'production'
  });
});

// ==========================================
// 認證路由 (Auth Routes)
// ==========================================

// Load auth routes
try {
  console.log('Loading auth routes...');
  const authRoutes = require('./routes/auth');
  app.use('/api/auth', authRoutes);
  console.log('✓ Auth routes loaded');
} catch (error) {
  console.error('✗ Failed to load auth routes:', error.message);
  
  // Fallback auth routes if file doesn't exist
  app.post('/api/auth/login', async (req, res) => {
    try {
      const db = require('./config/database');
      const { username, password } = req.body;
      
      const [users] = await db.execute(
        'SELECT * FROM users WHERE username = ? OR email = ?',
        [username, username]
      );
      
      if (users.length === 0) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }
      
      const user = users[0];
      const isValid = await bcrypt.compare(password, user.password);
      
      if (!isValid) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }
      
      // Generate tokens (simplified - use JWT in production)
      const accessToken = crypto.randomBytes(32).toString('hex');
      const refreshToken = crypto.randomBytes(32).toString('hex');
      
      res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role
          },
          accessToken,
          refreshToken
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Login failed'
      });
    }
  });
  
  app.post('/api/auth/logout', (req, res) => {
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  });
  
  app.get('/api/auth/me', async (req, res) => {
    // This should verify the token and return user info
    // Simplified for now
    res.json({
      success: true,
      data: {
        user: {
          id: 1,
          username: 'admin',
          email: 'admin@zeyanggroup.com.tw',
          role: 'admin'
        }
      }
    });
  });
  
  app.put('/api/auth/change-password', async (req, res) => {
    try {
      const db = require('./config/database');
      const { currentPassword, newPassword } = req.body;
      
      // This should get user from token
      // Simplified for now - using user id 1
      const userId = 1;
      
      const [users] = await db.execute(
        'SELECT * FROM users WHERE id = ?',
        [userId]
      );
      
      if (users.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
      
      const isValid = await bcrypt.compare(currentPassword, users[0].password);
      if (!isValid) {
        return res.status(400).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }
      
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      
      await db.execute(
        'UPDATE users SET password = ? WHERE id = ?',
        [hashedPassword, userId]
      );
      
      res.json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to change password'
      });
    }
  });
  
  app.post('/api/auth/refresh', (req, res) => {
    // Simplified token refresh
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token required'
      });
    }
    
    // Generate new tokens
    const newAccessToken = crypto.randomBytes(32).toString('hex');
    const newRefreshToken = crypto.randomBytes(32).toString('hex');
    
    res.json({
      success: true,
      data: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
      }
    });
  });
}

// ==========================================
// 專案路由 (Project Routes)
// ==========================================

// Load projects routes
try {
  console.log('Loading projects routes...');
  const projectRoutes = require('./routes/projects');
  app.use('/api/projects', projectRoutes);
  console.log('✓ Projects routes loaded');
} catch (error) {
  console.error('✗ Failed to load projects routes:', error.message);
}

// GET all projects
app.get('/api/projects', async (req, res) => {
  try {
    const db = require('./config/database');
    const { 
      page = 1, 
      limit = 10, 
      orderBy = 'created_at', 
      orderDir = 'DESC',
      category,
      status,
      display_page,
      is_featured,
      is_active = 1,
      search,
      format = 'admin'
    } = req.query;
    
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    let whereConditions = [];
    let params = [];
    
    // Note: The table uses 'title' not 'name' based on schema
    whereConditions.push('1=1'); // Always true condition to simplify logic
    
    if (is_active !== undefined) {
      whereConditions.push('is_active = 1');
    }
    
    if (category) {
      whereConditions.push('category = ?');
      params.push(category);
    }
    
    if (status) {
      whereConditions.push('status = ?');
      params.push(status);
    }
    
    if (display_page) {
      whereConditions.push('display_page = ?');
      params.push(display_page);
    }
    
    if (is_featured !== undefined) {
      whereConditions.push('is_featured = ?');
      params.push(is_featured);
    }
    
    if (search) {
      whereConditions.push('(title LIKE ? OR location LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    
    const whereClause = whereConditions.join(' AND ');
    
    // Count total
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM projects WHERE ${whereClause}`,
      params
    );
    const total = countResult[0].total;
    
    // Get projects
    const [projects] = await db.execute(
      `SELECT p.*,
        (SELECT COUNT(*) FROM project_images WHERE project_id = p.id) as image_count
       FROM projects p 
       WHERE ${whereClause}
       ORDER BY ${orderBy} ${orderDir} 
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );
    
    // Format projects with images
    const formattedProjects = await Promise.all(projects.map(async (project) => {
      let images = [];
      let mainImage = null;
      
      if (project.image_count > 0) {
        const [projectImages] = await db.execute(
          'SELECT * FROM project_images WHERE project_id = ? ORDER BY image_type DESC, display_order ASC',
          [project.id]
        );
        
        images = projectImages.map(img => ({
          id: img.id,
          file_path: img.file_path,
          file_name: img.file_name,
          mime_type: img.mime_type,
          size: img.size,
          type: img.image_type,
          display_order: img.display_order
        }));
        
        mainImage = projectImages.find(img => img.image_type === 'main') || projectImages[0];
      }
      
      return {
        ...project,
        name: project.name, // Add name field for compatibility
        main_image: mainImage ? {
          id: mainImage.id,
          file_path: mainImage.file_path,
          file_name: mainImage.file_name,
          type: mainImage.image_type
        } : null,
        images: images.filter(img => img.type !== 'main'),
        tags: []
      };
    }));
    
    // Return based on format
    if (format === 'frontend') {
      res.json({
        success: true,
        data: {
          items: formattedProjects
        }
      });
    } else {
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
    }
    
  } catch (error) {
    console.error('Projects list error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch projects'
    });
  }
});

// GET single project
app.get('/api/projects/:id', async (req, res) => {
  try {
    const db = require('./config/database');
    const projectId = req.params.id;
    
    // Try to get project by UUID, slug, or ID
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
    
    // Get images
    const [images] = await db.execute(
      'SELECT * FROM project_images WHERE project_id = ? ORDER BY displayOrder, id',
      [project.id]
    );
    
    const mainImage = images.find(img => img.isMain === 1) || images[0] || null;
    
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
        file_path: mainImage.url || mainImage.path,
        file_name: mainImage.originalName || mainImage.filename,
        type: mainImage.isMain ? 'main' : 'gallery',
        display_order: mainImage.displayOrder || 0
      } : null,
      images: images.filter(img => img.isMain !== 1).map(img => ({
        id: img.id,
        file_path: img.url || img.path,
        file_name: img.originalName || img.filename,
        type: img.isMain ? 'main' : 'gallery',
        display_order: img.displayOrder || 0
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
      message: 'Failed to fetch project'
    });
  }
});

// GET project by slug
app.get('/api/projects/slug/:slug', async (req, res) => {
  try {
    const db = require('./config/database');
    const { slug } = req.params;
    
    const [projects] = await db.execute(
      'SELECT * FROM projects WHERE slug = ? AND is_active = 1',
      [slug]
    );
    
    if (projects.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    const project = projects[0];
    
    // Get images
    const [images] = await db.execute(
      'SELECT * FROM project_images WHERE project_id = ? ORDER BY displayOrder, id',
      [project.id]
    );
    
    const mainImage = images.find(img => img.isMain === 1) || images[0] || null;
    
    res.json({
      success: true,
      data: {
        project: {
          ...project,
          name: project.name,
          main_image: mainImage,
          images: images.filter(img => img.image_type !== 'main'),
          tags: []
        }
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

// GET search projects
app.get('/api/projects/search', async (req, res) => {
  try {
    const db = require('./config/database');
    const { q, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    if (!q) {
      return res.json({
        success: true,
        data: {
          projects: [],
          pagination: {
            total: 0,
            page: 1,
            limit: parseInt(limit),
            pages: 0
          }
        }
      });
    }
    
    const searchPattern = `%${q}%`;
    
    // Count total
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM projects 
       WHERE is_active = 1 AND (title LIKE ? OR description LIKE ? OR location LIKE ?)`,
      [searchPattern, searchPattern, searchPattern]
    );
    const total = countResult[0].total;
    
    // Get projects
    const [projects] = await db.execute(
      `SELECT * FROM projects 
       WHERE is_active = 1 AND (title LIKE ? OR description LIKE ? OR location LIKE ?)
       ORDER BY is_featured DESC, created_at DESC
       LIMIT ? OFFSET ?`,
      [searchPattern, searchPattern, searchPattern, parseInt(limit), offset]
    );
    
    res.json({
      success: true,
      data: {
        projects: projects.map(p => ({ ...p, name: p.title })),
        pagination: {
          total: total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Search projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search projects'
    });
  }
});

// GET related projects
app.get('/api/projects/:slug/related', async (req, res) => {
  try {
    const db = require('./config/database');
    const { slug } = req.params;
    const { limit = 4 } = req.query;
    
    // First get the current project
    const [currentProjects] = await db.execute(
      'SELECT * FROM projects WHERE slug = ? AND is_active = 1',
      [slug]
    );
    
    if (currentProjects.length === 0) {
      return res.json({
        success: true,
        data: { items: [] }
      });
    }
    
    const currentProject = currentProjects[0];
    
    // Get related projects
    const [relatedProjects] = await db.execute(
      `SELECT * FROM projects 
       WHERE is_active = 1 
       AND id != ?
       AND (category = ? OR location = ? OR display_page = ?)
       ORDER BY is_featured DESC, created_at DESC
       LIMIT ?`,
      [currentProject.id, currentProject.category, currentProject.location, currentProject.display_page, parseInt(limit)]
    );
    
    res.json({
      success: true,
      data: {
        items: relatedProjects.map(p => ({ ...p, name: p.title }))
      }
    });
  } catch (error) {
    console.error('Get related projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch related projects'
    });
  }
});

// GET featured projects
app.get('/api/projects/featured', async (req, res) => {
  try {
    const db = require('./config/database');
    const { limit = 6, display_page } = req.query;
    
    let query = `
      SELECT p.*, 
        (SELECT COUNT(*) FROM project_images WHERE project_id = p.id) as image_count
      FROM projects p 
      WHERE p.is_active = 1 AND p.is_featured = 1
    `;
    
    const params = [];
    
    if (display_page) {
      query += ' AND p.display_page = ?';
      params.push(display_page);
    }
    
    query += ' ORDER BY p.display_order DESC, p.created_at DESC LIMIT ?';
    params.push(parseInt(limit));
    
    const [projects] = await db.execute(query, params);
    
    // Format projects with images
    const formattedProjects = await Promise.all(projects.map(async (project) => {
      let images = [];
      let mainImage = null;
      
      if (project.image_count > 0) {
        const [projectImages] = await db.execute(
          'SELECT * FROM project_images WHERE project_id = ? ORDER BY image_type DESC, display_order ASC',
          [project.id]
        );
        
        images = projectImages;
        mainImage = projectImages.find(img => img.image_type === 'main') || projectImages[0];
      }
      
      return {
        ...project,
        name: project.name,
        main_image: mainImage ? {
          id: mainImage.id,
          file_path: mainImage.file_path,
          file_name: mainImage.file_name,
          type: mainImage.image_type
        } : null,
        images: images.filter(img => img.image_type !== 'main'),
        tags: []
      };
    }));
    
    res.json({
      success: true,
      data: {
        items: formattedProjects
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

// POST create project
app.post('/api/projects', async (req, res) => {
  try {
    const db = require('./config/database');
    const {
      name,
      slug,
      subtitle,
      description,
      location,
      address,
      base_address,
      year,
      area,
      floor_plan_info,
      unit_count,
      display_order,
      status,
      category,
      display_page,
      is_featured,
      is_active = 1,
      facebook_page,
      booking_phone,
      info_website,
      price,
      meta_title,
      meta_description,
      custom_fields
    } = req.body;
    
    // Generate UUID
    const uuid = crypto.randomUUID();
    
    // Generate slug if not provided
    const projectSlug = slug || name.toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
      .replace(/^-|-$/g, '');
    
    const [result] = await db.execute(
      `INSERT INTO projects (
        uuid, slug, name, subtitle, description, location, address, base_address,
        year, area, floor_plan_info, unit_count, display_order, status, category, display_page, 
        is_featured, is_active, facebook_page, booking_phone, info_website, price,
        meta_title, meta_description, custom_fields, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        uuid, projectSlug, name, subtitle || null, description || null, location, address || null, base_address || null,
        year || null, area || null, floor_plan_info || null, unit_count || 0, display_order || 0, 
        status || 'planning', category || null, display_page || null,
        is_featured ? 1 : 0, is_active ? 1 : 0, facebook_page || null, booking_phone || null, 
        info_website || null, price || null, meta_title || null, meta_description || null,
        custom_fields ? JSON.stringify(custom_fields) : null
      ]
    );
    
    // Get the created project
    const [projects] = await db.execute(
      'SELECT * FROM projects WHERE id = ?',
      [result.insertId]
    );
    
    res.json({
      success: true,
      data: {
        project: projects[0]
      }
    });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create project',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// UPDATE project
app.put('/api/projects/:id', async (req, res) => {
  try {
    const db = require('./config/database');
    const { 
      name,
      subtitle,
      description, 
      location,
      address,
      base_address,
      year,
      area,
      floor_plan_info,
      unit_count,
      display_order,
      is_featured, 
      is_active, 
      display_page,
      price,
      status,
      category,
      facebook_page,
      booking_phone,
      info_website,
      meta_title,
      meta_description,
      custom_fields
    } = req.body;
    
    // Build dynamic update query
    const updateFields = [];
    const values = [];
    
    // Use 'name' field consistently
    if (name !== undefined) {
      updateFields.push('name = ?');
      values.push(name);
    }
    if (subtitle !== undefined) {
      updateFields.push('subtitle = ?');
      values.push(subtitle || null);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      values.push(description || null);
    }
    if (location !== undefined) {
      updateFields.push('location = ?');
      values.push(location);
    }
    if (address !== undefined) {
      updateFields.push('address = ?');
      values.push(address || null);
    }
    if (base_address !== undefined) {
      updateFields.push('base_address = ?');
      values.push(base_address || null);
    }
    if (year !== undefined) {
      updateFields.push('year = ?');
      values.push(year || null);
    }
    if (area !== undefined) {
      updateFields.push('area = ?');
      values.push(area || null);
    }
    if (floor_plan_info !== undefined) {
      updateFields.push('floor_plan_info = ?');
      values.push(floor_plan_info || null);
    }
    if (unit_count !== undefined) {
      updateFields.push('unit_count = ?');
      values.push(unit_count || 0);
    }
    if (display_order !== undefined) {
      updateFields.push('display_order = ?');
      values.push(display_order || 0);
    }
    if (is_featured !== undefined) {
      updateFields.push('is_featured = ?');
      values.push(is_featured ? 1 : 0);
    }
    if (is_active !== undefined) {
      updateFields.push('is_active = ?');
      values.push(is_active ? 1 : 0);
    }
    if (display_page !== undefined) {
      updateFields.push('display_page = ?');
      values.push(display_page || null);
    }
    if (price !== undefined) {
      updateFields.push('price = ?');
      values.push(price || null);
    }
    if (status !== undefined) {
      updateFields.push('status = ?');
      values.push(status || 'planning');
    }
    if (category !== undefined) {
      updateFields.push('category = ?');
      values.push(category || null);
    }
    if (facebook_page !== undefined) {
      updateFields.push('facebook_page = ?');
      values.push(facebook_page || null);
    }
    if (booking_phone !== undefined) {
      updateFields.push('booking_phone = ?');
      values.push(booking_phone || null);
    }
    if (info_website !== undefined) {
      updateFields.push('info_website = ?');
      values.push(info_website || null);
    }
    if (meta_title !== undefined) {
      updateFields.push('meta_title = ?');
      values.push(meta_title || null);
    }
    if (meta_description !== undefined) {
      updateFields.push('meta_description = ?');
      values.push(meta_description || null);
    }
    if (custom_fields !== undefined) {
      updateFields.push('custom_fields = ?');
      values.push(custom_fields ? JSON.stringify(custom_fields) : null);
    }
    
    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }
    
    // Always update timestamp
    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    
    // Add ID for WHERE clause (support UUID, slug, or ID)
    values.push(req.params.id, req.params.id, req.params.id);
    
    const query = `UPDATE projects SET ${updateFields.join(', ')} WHERE (uuid = ? OR slug = ? OR id = ?)`;
    
    console.log('Update query:', query.substring(0, 100) + '...');
    console.log('Values count:', values.length);
    
    const [result] = await db.execute(query, values);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Project updated successfully'
    });
  } catch (error) {
    console.error('Update project error:', error);
    console.error('SQL Error:', error.sqlMessage || error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to update project',
      error: process.env.NODE_ENV === 'development' ? {
        message: error.sqlMessage || error.message,
        code: error.code
      } : undefined
    });
  }
});

// PATCH project status
app.patch('/api/projects/:id/status', async (req, res) => {
  try {
    const db = require('./config/database');
    const { id } = req.params;
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }
    
    await db.execute(
      'UPDATE projects SET status = ?, updated_at = NOW() WHERE (uuid = ? OR id = ?)',
      [status, id, id]
    );
    
    res.json({
      success: true,
      message: 'Project status updated successfully'
    });
  } catch (error) {
    console.error('Update project status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update project status'
    });
  }
});

// DELETE project
app.delete('/api/projects/:id', async (req, res) => {
  try {
    const db = require('./config/database');
    const { hardDelete } = req.query;
    
    if (hardDelete === 'true') {
      // Hard delete
      await db.execute(
        'DELETE FROM projects WHERE (uuid = ? OR id = ?)',
        [req.params.id, req.params.id]
      );
    } else {
      // Soft delete
      await db.execute(
        'UPDATE projects SET is_active = 0 WHERE (uuid = ? OR id = ?)',
        [req.params.id, req.params.id]
      );
    }
    
    res.json({
      success: true,
      message: 'Project deleted successfully'
    });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete project'
    });
  }
});

// PUT reorder projects
app.put('/api/projects/reorder', async (req, res) => {
  try {
    const db = require('./config/database');
    const { orders } = req.body; // Array of { id, display_order }
    
    if (!orders || !Array.isArray(orders)) {
      return res.status(400).json({
        success: false,
        message: 'Orders array is required'
      });
    }
    
    // Update each project's display order
    for (const order of orders) {
      await db.execute(
        'UPDATE projects SET display_order = ? WHERE id = ?',
        [order.display_order, order.id]
      );
    }
    
    res.json({
      success: true,
      message: 'Projects reordered successfully'
    });
  } catch (error) {
    console.error('Reorder projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reorder projects'
    });
  }
});

// ==========================================
// 專案圖片管理 (Project Images)
// ==========================================

// ADD project image
app.post('/api/projects/:projectId/images', async (req, res) => {
  try {
    const db = require('./config/database');
    const { file_path, file_name, type, display_order, mime_type, size } = req.body;
    const projectId = req.params.projectId;
    
    // Get numeric project ID
    const [projects] = await db.execute(
      'SELECT id FROM projects WHERE (uuid = ? OR id = ?)',
      [projectId, projectId]
    );
    
    if (projects.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    const numericProjectId = projects[0].id;
    
    // Extract file_name from file_path if not provided
    const fileName = file_name || (file_path ? file_path.split('/').pop() : '');
    
    // Map type to image_type for database
    const imageType = type === 'main' ? 'main' : 
                     type === 'image' ? 'gallery' : 
                     type || 'gallery';
    
    const [result] = await db.execute(
      `INSERT INTO project_images (project_id, file_path, file_name, mime_type, size, image_type, display_order) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        numericProjectId,
        file_path || '', 
        fileName || '',
        mime_type || 'image/jpeg',
        size || 0,
        imageType,
        display_order || 0
      ]
    );
    
    res.json({
      success: true,
      data: {
        id: result.insertId,
        message: 'Image added successfully'
      }
    });
  } catch (error) {
    console.error('Add image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add image'
    });
  }
});

// UPDATE project image
app.put('/api/projects/:projectId/images/:imageId', async (req, res) => {
  try {
    const db = require('./config/database');
    const { projectId, imageId } = req.params;
    const { display_order, type, file_name } = req.body;
    
    // Build update query
    const updateFields = [];
    const values = [];
    
    if (display_order !== undefined) {
      updateFields.push('display_order = ?');
      values.push(display_order);
    }
    if (type !== undefined) {
      const imageType = type === 'main' ? 'main' : 
                       type === 'image' ? 'gallery' : 
                       type || 'gallery';
      updateFields.push('image_type = ?');
      values.push(imageType);
    }
    if (file_name !== undefined) {
      updateFields.push('file_name = ?');
      values.push(file_name);
    }
    
    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }
    
    // Get numeric project ID
    const [projects] = await db.execute(
      'SELECT id FROM projects WHERE (uuid = ? OR id = ?)',
      [projectId, projectId]
    );
    
    if (projects.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    values.push(imageId, projects[0].id);
    
    await db.execute(
      `UPDATE project_images SET ${updateFields.join(', ')} WHERE id = ? AND project_id = ?`,
      values
    );
    
    res.json({
      success: true,
      message: 'Image updated successfully'
    });
  } catch (error) {
    console.error('Update image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update image'
    });
  }
});

// DELETE project image
app.delete('/api/projects/:projectId/images/:imageId', async (req, res) => {
  try {
    const db = require('./config/database');
    const { projectId, imageId } = req.params;
    
    // Get numeric project ID
    const [projects] = await db.execute(
      'SELECT id FROM projects WHERE (uuid = ? OR id = ?)',
      [projectId, projectId]
    );
    
    if (projects.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    const numericProjectId = projects[0].id;
    
    await db.execute(
      'DELETE FROM project_images WHERE id = ? AND project_id = ?',
      [imageId, numericProjectId]
    );
    
    res.json({
      success: true,
      message: 'Image deleted successfully'
    });
  } catch (error) {
    console.error('Delete image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete image'
    });
  }
});

// SET main image
app.post('/api/projects/:projectId/images/:imageId/set-main', async (req, res) => {
  try {
    const db = require('./config/database');
    const { projectId, imageId } = req.params;
    
    // Get numeric project ID
    const [projects] = await db.execute(
      'SELECT id FROM projects WHERE (uuid = ? OR id = ?)',
      [projectId, projectId]
    );
    
    if (projects.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    const numericProjectId = projects[0].id;
    
    // First, unset any existing main image
    await db.execute(
      `UPDATE project_images SET image_type = 'gallery' WHERE project_id = ? AND image_type = 'main'`,
      [numericProjectId]
    );
    
    // Then set the new main image
    await db.execute(
      `UPDATE project_images SET image_type = 'main' WHERE id = ? AND project_id = ?`,
      [imageId, numericProjectId]
    );
    
    res.json({
      success: true,
      message: 'Main image set successfully'
    });
  } catch (error) {
    console.error('Set main image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to set main image'
    });
  }
});

// PUT reorder project images
app.put('/api/projects/:projectId/images/reorder', async (req, res) => {
  try {
    const db = require('./config/database');
    const { projectId } = req.params;
    const { orders } = req.body; // Array of { id, display_order }
    
    if (!orders || !Array.isArray(orders)) {
      return res.status(400).json({
        success: false,
        message: 'Orders array is required'
      });
    }
    
    // Get numeric project ID
    const [projects] = await db.execute(
      'SELECT id FROM projects WHERE (uuid = ? OR id = ?)',
      [projectId, projectId]
    );
    
    if (projects.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    
    const numericProjectId = projects[0].id;
    
    // Update each image's display order
    for (const order of orders) {
      await db.execute(
        'UPDATE project_images SET display_order = ? WHERE id = ? AND project_id = ?',
        [order.display_order, order.id, numericProjectId]
      );
    }
    
    res.json({
      success: true,
      message: 'Images reordered successfully'
    });
  } catch (error) {
    console.error('Reorder images error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reorder images'
    });
  }
});

// ==========================================
// 聯絡表單 (Contacts)
// ==========================================

// GET all contacts (for admin)
app.get('/api/contacts', async (req, res) => {
  try {
    const db = require('./config/database');
    
    // Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    
    // Filter parameters
    const { is_read, is_replied, search } = req.query;
    
    // Build query conditions
    let whereConditions = [];
    let queryParams = [];
    
    if (is_read !== undefined) {
      whereConditions.push('is_read = ?');
      queryParams.push(is_read === 'true' ? 1 : 0);
    }
    
    if (is_replied !== undefined) {
      whereConditions.push('is_replied = ?');
      queryParams.push(is_replied === 'true' ? 1 : 0);
    }
    
    if (search) {
      whereConditions.push('(name LIKE ? OR email LIKE ? OR message LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    
    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}` 
      : '';
    
    // Get total count
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM contacts ${whereClause}`,
      queryParams
    );
    const total = countResult[0].total;
    
    // Get contacts
    const [contacts] = await db.execute(
      `SELECT * FROM contacts 
       ${whereClause} 
       ORDER BY created_at DESC 
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );
    
    res.json({
      success: true,
      data: {
        contacts: contacts,
        pagination: {
          total: total,
          page: page,
          limit: limit,
          pages: Math.ceil(total / limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      }
    });
    
  } catch (error) {
    console.error('Fetch contacts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contacts'
    });
  }
});

// POST contact
app.post('/api/contacts', async (req, res) => {
  try {
    const db = require('./config/database');
    
    // Get data from request (matching frontend format)
    const { 
      name,
      email,
      gender,
      phone,
      company,
      requirement,
      subject,
      message
    } = req.body;
    
    // Validate required fields
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: '請填寫必填欄位',
        errors: {
          name: !name ? '姓名為必填' : null,
          email: !email ? '電子郵件為必填' : null,
          message: !message ? '訊息內容為必填' : null
        }
      });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: '電子郵件格式不正確'
      });
    }
    
    // Insert into database
    const [result] = await db.execute(
      `INSERT INTO contacts (
        name, 
        email, 
        gender, 
        phone, 
        company, 
        requirement, 
        subject, 
        message, 
        source, 
        is_read, 
        is_replied,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        name,
        email,
        gender || null,
        phone || null,
        company || null,
        requirement || null,
        subject || null,
        message,
        'website',
        0,
        0
      ]
    );
    
    res.json({
      success: true,
      data: {
        id: result.insertId,
        message: '您的訊息已成功送出，我們會盡快與您聯繫。'
      }
    });
    
  } catch (error) {
    console.error('Contact creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create contact'
    });
  }
});

// GET single contact (MUST BE AFTER /api/contacts/export)
app.get('/api/contacts/:id', async (req, res) => {
  try {
    const db = require('./config/database');
    const { id } = req.params;
    
    // Check if this is actually the export route
    if (id === 'export') {
      // Handle export
      const { is_read, is_replied, search } = req.query;
      
      let whereConditions = [];
      let queryParams = [];
      
      if (is_read !== undefined) {
        whereConditions.push('is_read = ?');
        queryParams.push(is_read === 'true' ? 1 : 0);
      }
      
      if (is_replied !== undefined) {
        whereConditions.push('is_replied = ?');
        queryParams.push(is_replied === 'true' ? 1 : 0);
      }
      
      if (search) {
        whereConditions.push('(name LIKE ? OR email LIKE ? OR message LIKE ?)');
        queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }
      
      const whereClause = whereConditions.length > 0 
        ? `WHERE ${whereConditions.join(' AND ')}` 
        : '';
      
      // Get contacts
      const [contacts] = await db.execute(
        `SELECT * FROM contacts ${whereClause} ORDER BY created_at DESC`,
        queryParams
      );
      
      // Generate CSV
      const csvHeader = 'ID,姓名,電子郵件,性別,電話,公司,需求項目,主旨,訊息,狀態,建立時間\n';
      const csvRows = contacts.map(c => {
        const status = c.is_replied ? '已回覆' : (c.is_read ? '已讀' : '未讀');
        return [
          c.id,
          `"${c.name || ''}"`,
          c.email || '',
          c.gender || '',
          c.phone || '',
          `"${c.company || ''}"`,
          `"${c.requirement || ''}"`,
          `"${c.subject || ''}"`,
          `"${(c.message || '').replace(/"/g, '""')}"`,
          status,
          c.created_at
        ].join(',');
      }).join('\n');
      
      const csv = '\ufeff' + csvHeader + csvRows;
      
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename=contacts-${new Date().toISOString().split('T')[0]}.csv`);
      
      return res.send(csv);
    }
    
    const [contacts] = await db.execute(
      'SELECT * FROM contacts WHERE id = ?',
      [id]
    );
    
    if (contacts.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }
    
    res.json({
      success: true,
      data: {
        contact: contacts[0]
      }
    });
    
  } catch (error) {
    console.error('Fetch contact error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contact'
    });
  }
});

// PUT mark as read
app.put('/api/contacts/:id/read', async (req, res) => {
  try {
    const db = require('./config/database');
    const { id } = req.params;
    
    // Update to read
    await db.execute(
      'UPDATE contacts SET is_read = 1, read_at = NOW() WHERE id = ?',
      [id]
    );
    
    // Get updated data
    const [contacts] = await db.execute(
      'SELECT * FROM contacts WHERE id = ?',
      [id]
    );
    
    if (contacts.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }
    
    res.json({
      success: true,
      data: {
        contact: contacts[0],
        message: '已標記為已讀'
      }
    });
    
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark as read'
    });
  }
});

// PUT mark as replied
app.put('/api/contacts/:id/mark-replied', async (req, res) => {
  try {
    const db = require('./config/database');
    const { id } = req.params;
    
    await db.execute(
      'UPDATE contacts SET is_replied = 1, replied_at = NOW() WHERE id = ?',
      [id]
    );
    
    // Get updated data
    const [contacts] = await db.execute(
      'SELECT * FROM contacts WHERE id = ?',
      [id]
    );
    
    if (contacts.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }
    
    res.json({
      success: true,
      data: {
        contact: contacts[0],
        message: '已標記為已回覆'
      }
    });
    
  } catch (error) {
    console.error('Mark as replied error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark as replied'
    });
  }
});

// PUT update notes
app.put('/api/contacts/:id/notes', async (req, res) => {
  try {
    const db = require('./config/database');
    const { id } = req.params;
    const { notes } = req.body;
    
    await db.execute(
      'UPDATE contacts SET notes = ? WHERE id = ?',
      [notes || '', id]
    );
    
    // Get updated data
    const [contacts] = await db.execute(
      'SELECT * FROM contacts WHERE id = ?',
      [id]
    );
    
    if (contacts.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }
    
    res.json({
      success: true,
      data: {
        contact: contacts[0],
        message: '備註已更新'
      }
    });
    
  } catch (error) {
    console.error('Update notes error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update notes'
    });
  }
});

// PUT reply to contact
app.put('/api/contacts/:id/reply', async (req, res) => {
  try {
    const db = require('./config/database');
    const { id } = req.params;
    const { message, notes } = req.body;
    
    // Update reply status and notes
    await db.execute(
      'UPDATE contacts SET is_replied = 1, replied_at = NOW(), notes = ? WHERE id = ?',
      [notes || '', id]
    );
    
    res.json({
      success: true,
      message: '回覆已發送'
    });
    
  } catch (error) {
    console.error('Reply error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send reply'
    });
  }
});

// DELETE contact
app.delete('/api/contacts/:id', async (req, res) => {
  try {
    const db = require('./config/database');
    const { id } = req.params;
    
    const [result] = await db.execute(
      'DELETE FROM contacts WHERE id = ?',
      [id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }
    
    res.json({
      success: true,
      message: '聯絡表單已刪除'
    });
    
  } catch (error) {
    console.error('Delete contact error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete contact'
    });
  }
});

// PUT bulk mark as read
app.put('/api/contacts/bulk-read', async (req, res) => {
  try {
    const db = require('./config/database');
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No IDs provided'
      });
    }
    
    const placeholders = ids.map(() => '?').join(',');
    await db.execute(
      `UPDATE contacts SET is_read = 1, read_at = NOW() WHERE id IN (${placeholders})`,
      ids
    );
    
    res.json({
      success: true,
      message: `${ids.length} 筆聯絡表單已標記為已讀`
    });
    
  } catch (error) {
    console.error('Bulk mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark as read'
    });
  }
});

// POST bulk delete
app.post('/api/contacts/bulk-delete', async (req, res) => {
  try {
    const db = require('./config/database');
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No IDs provided'
      });
    }
    
    const placeholders = ids.map(() => '?').join(',');
    const [result] = await db.execute(
      `DELETE FROM contacts WHERE id IN (${placeholders})`,
      ids
    );
    
    res.json({
      success: true,
      message: `${result.affectedRows} 筆聯絡表單已刪除`
    });
    
  } catch (error) {
    console.error('Bulk delete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete contacts'
    });
  }
});

// GET export contacts (CSV) - REMOVED (handled in /api/contacts/:id route)
// This route is commented out because it's handled in the :id route above
/* app.get('/api/contacts/export', async (req, res) => {
  try {
    const db = require('./config/database');
    
    // Get filter parameters
    const { is_read, is_replied, search } = req.query;
    
    let whereConditions = [];
    let queryParams = [];
    
    if (is_read !== undefined) {
      whereConditions.push('is_read = ?');
      queryParams.push(is_read === 'true' ? 1 : 0);
    }
    
    if (is_replied !== undefined) {
      whereConditions.push('is_replied = ?');
      queryParams.push(is_replied === 'true' ? 1 : 0);
    }
    
    if (search) {
      whereConditions.push('(name LIKE ? OR email LIKE ? OR message LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    
    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}` 
      : '';
    
    // Get contacts
    const [contacts] = await db.execute(
      `SELECT * FROM contacts ${whereClause} ORDER BY created_at DESC`,
      queryParams
    );
    
    // Generate CSV
    const csvHeader = 'ID,姓名,電子郵件,性別,電話,公司,需求項目,主旨,訊息,狀態,建立時間\n';
    const csvRows = contacts.map(c => {
      const status = c.is_replied ? '已回覆' : (c.is_read ? '已讀' : '未讀');
      return [
        c.id,
        `"${c.name || ''}"`,
        c.email || '',
        c.gender || '',
        c.phone || '',
        `"${c.company || ''}"`,
        `"${c.requirement || ''}"`,
        `"${c.subject || ''}"`,
        `"${(c.message || '').replace(/"/g, '""')}"`,
        status,
        c.created_at
      ].join(',');
    }).join('\n');
    
    const csv = '\ufeff' + csvHeader + csvRows; // Add BOM for Chinese support
    
    // Set response headers
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=contacts-${new Date().toISOString().split('T')[0]}.csv`);
    
    res.send(csv);
    
  } catch (error) {
    console.error('Export contacts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export contacts'
    });
  }
}); */

// ==========================================
// 標籤管理 (Tags)
// ==========================================

// GET all tags
app.get('/api/tags', async (req, res) => {
  try {
    const db = require('./config/database');
    const { search } = req.query;
    
    let query = 'SELECT * FROM tags';
    let params = [];
    
    if (search) {
      query += ' WHERE name LIKE ?';
      params.push(`%${search}%`);
    }
    
    query += ' ORDER BY name';
    
    const [rows] = await db.execute(query, params);
    
    res.json({
      success: true,
      data: rows // Note: Frontend expects array directly for tags
    });
  } catch (error) {
    console.error('Tags error:', error.message);
    // Return empty array if tags table doesn't exist
    res.json({
      success: true,
      data: []
    });
  }
});

// POST create tag
app.post('/api/tags', async (req, res) => {
  try {
    const db = require('./config/database');
    const { name, description } = req.body;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Tag name is required'
      });
    }
    
    // Generate slug from name
    const slug = name.toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
      .replace(/^-|-$/g, '');
    
    const [result] = await db.execute(
      'INSERT INTO tags (name, slug, description, created_at) VALUES (?, ?, ?, NOW())',
      [name, slug, description || null]
    );
    
    const [tags] = await db.execute(
      'SELECT * FROM tags WHERE id = ?',
      [result.insertId]
    );
    
    res.json({
      success: true,
      data: {
        tag: tags[0]
      }
    });
  } catch (error) {
    console.error('Create tag error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create tag'
    });
  }
});

// GET single tag
app.get('/api/tags/:id', async (req, res) => {
  try {
    const db = require('./config/database');
    const { id } = req.params;
    
    const [tags] = await db.execute(
      'SELECT * FROM tags WHERE id = ?',
      [id]
    );
    
    if (tags.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Tag not found'
      });
    }
    
    res.json({
      success: true,
      data: {
        tag: tags[0]
      }
    });
  } catch (error) {
    console.error('Get tag error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tag'
    });
  }
});

// PUT update tag
app.put('/api/tags/:id', async (req, res) => {
  try {
    const db = require('./config/database');
    const { id } = req.params;
    const { name, description } = req.body;
    
    const updateFields = [];
    const values = [];
    
    if (name !== undefined) {
      updateFields.push('name = ?');
      values.push(name);
      // Also update slug
      const slug = name.toLowerCase()
        .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
        .replace(/^-|-$/g, '');
      updateFields.push('slug = ?');
      values.push(slug);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      values.push(description);
    }
    
    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }
    
    values.push(id);
    
    await db.execute(
      `UPDATE tags SET ${updateFields.join(', ')} WHERE id = ?`,
      values
    );
    
    const [tags] = await db.execute(
      'SELECT * FROM tags WHERE id = ?',
      [id]
    );
    
    res.json({
      success: true,
      data: {
        tag: tags[0]
      }
    });
  } catch (error) {
    console.error('Update tag error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update tag'
    });
  }
});

// DELETE tag
app.delete('/api/tags/:id', async (req, res) => {
  try {
    const db = require('./config/database');
    const { id } = req.params;
    
    await db.execute(
      'DELETE FROM tags WHERE id = ?',
      [id]
    );
    
    res.json({
      success: true,
      message: 'Tag deleted successfully'
    });
  } catch (error) {
    console.error('Delete tag error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete tag'
    });
  }
});

// POST bulk delete tags
app.post('/api/tags/bulk/delete', async (req, res) => {
  try {
    const db = require('./config/database');
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No IDs provided'
      });
    }
    
    const placeholders = ids.map(() => '?').join(',');
    await db.execute(
      `DELETE FROM tags WHERE id IN (${placeholders})`,
      ids
    );
    
    res.json({
      success: true,
      message: `${ids.length} tags deleted successfully`
    });
  } catch (error) {
    console.error('Bulk delete tags error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete tags'
    });
  }
});

// POST merge tags
app.post('/api/tags/:sourceId/merge', async (req, res) => {
  try {
    const db = require('./config/database');
    const { sourceId } = req.params;
    const { targetId } = req.body;
    
    if (!targetId) {
      return res.status(400).json({
        success: false,
        message: 'Target tag ID is required'
      });
    }
    
    // Update all project_tags to use target tag
    await db.execute(
      'UPDATE project_tags SET tag_id = ? WHERE tag_id = ?',
      [targetId, sourceId]
    );
    
    // Delete source tag
    await db.execute(
      'DELETE FROM tags WHERE id = ?',
      [sourceId]
    );
    
    res.json({
      success: true,
      message: 'Tags merged successfully'
    });
  } catch (error) {
    console.error('Merge tags error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to merge tags'
    });
  }
});

// ==========================================
// 儀表板和統計 (Dashboard & Statistics)
// ==========================================

// Dashboard stats route
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const db = require('./config/database');
    
    // Get projects count
    let totalProjects = 0;
    let featuredProjects = 0;
    
    try {
      const [[{ total }]] = await db.execute(
        'SELECT COUNT(*) as total FROM projects WHERE is_active = 1'
      );
      totalProjects = total;
      
      const [[{ featured }]] = await db.execute(
        'SELECT COUNT(*) as featured FROM projects WHERE is_featured = 1 AND is_active = 1'
      );
      featuredProjects = featured;
    } catch (e) {
      console.log('Projects stats error:', e.message);
    }
    
    // Get contacts count
    let totalContacts = 0;
    let unreadContacts = 0;
    
    try {
      const [[{ total }]] = await db.execute(
        'SELECT COUNT(*) as total FROM contacts'
      );
      totalContacts = total;
      
      const [[{ unread }]] = await db.execute(
        'SELECT COUNT(*) as unread FROM contacts WHERE is_read = 0'
      );
      unreadContacts = unread;
    } catch (e) {
      console.log('Contacts stats error:', e.message);
    }
    
    res.json({
      success: true,
      data: {
        projects: {
          total: totalProjects,
          featured: featuredProjects,
          active: totalProjects
        },
        contacts: {
          total: totalContacts,
          unread: unreadContacts,
          thisMonth: 0
        },
        recentActivities: {
          projects: [],
          contacts: []
        }
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.json({
      success: true,
      data: {
        projects: { total: 0, featured: 0, active: 0 },
        contacts: { total: 0, unread: 0, thisMonth: 0 },
        recentActivities: { projects: [], contacts: [] }
      }
    });
  }
});

// Statistics route
app.get('/api/statistics/overview', (req, res) => {
  res.json({
    success: true,
    data: {
      totalProjects: 0,
      totalContacts: 0,
      totalViews: 0,
      conversionRate: 0
    }
  });
});

// ==========================================
// 設定管理 (Settings) - Basic Implementation
// ==========================================

// Settings route (return empty for now)
app.get('/api/settings', (req, res) => {
  res.json({
    success: true,
    data: []
  });
});

// PUT update settings
app.put('/api/settings', async (req, res) => {
  try {
    const db = require('./config/database');
    const { settings } = req.body;
    
    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'Settings object is required'
      });
    }
    
    // Update each setting
    for (const [key, data] of Object.entries(settings)) {
      const { value, type = 'string', category = 'general' } = data;
      
      // Check if setting exists
      const [existing] = await db.execute(
        'SELECT id FROM settings WHERE setting_key = ?',
        [key]
      );
      
      if (existing.length > 0) {
        // Update existing
        await db.execute(
          'UPDATE settings SET setting_value = ?, setting_type = ?, setting_group = ? WHERE setting_key = ?',
          [JSON.stringify(value), type, category, key]
        );
      } else {
        // Insert new
        await db.execute(
          'INSERT INTO settings (setting_key, setting_value, setting_type, setting_group) VALUES (?, ?, ?, ?)',
          [key, JSON.stringify(value), type, category]
        );
      }
    }
    
    res.json({
      success: true,
      message: 'Settings updated successfully'
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update settings'
    });
  }
});

// ==========================================
// Catch-all handlers
// ==========================================

// Catch all handler for API routes
app.use('/api/*', (req, res) => {
  console.log('404 API endpoint:', req.originalUrl);
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.originalUrl}`
  });
});

// Catch all handler for frontend routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../index.html'));
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

// ==========================================
// Start server
// ==========================================

// Start server - Passenger compatible
if (typeof(PhusionPassenger) !== 'undefined') {
  app.listen('passenger', () => {
    console.log('App running under Passenger');
  });
} else {
  const PORT = process.env.PORT || 5002;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'production'}`);
  });
}