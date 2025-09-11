const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get dashboard statistics
router.get('/stats', async (req, res) => {
  try {
    // Get projects statistics
    const [[{ totalProjects }]] = await db.execute(
      'SELECT COUNT(*) as totalProjects FROM projects WHERE is_active = 1'
    );
    
    const [[{ featuredProjects }]] = await db.execute(
      'SELECT COUNT(*) as featuredProjects FROM projects WHERE is_featured = 1 AND is_active = 1'
    );
    
    // Get contacts statistics
    const [[{ totalContacts }]] = await db.execute(
      'SELECT COUNT(*) as totalContacts FROM contacts'
    );
    
    const [[{ unreadContacts }]] = await db.execute(
      'SELECT COUNT(*) as unreadContacts FROM contacts WHERE is_read = 0'
    );
    
    // Get recent activities
    const [recentProjects] = await db.execute(
      'SELECT id, name, created_at FROM projects WHERE is_active = 1 ORDER BY created_at DESC LIMIT 5'
    );
    
    const [recentContacts] = await db.execute(
      'SELECT id, name, created_at FROM contacts ORDER BY created_at DESC LIMIT 5'
    );
    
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
          thisMonth: 0 // TODO: 計算本月聯絡數
        },
        recentActivities: {
          projects: recentProjects,
          contacts: recentContacts
        }
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics'
    });
  }
});

module.exports = router;