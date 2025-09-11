const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get all tags
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM tags WHERE is_active = 1 ORDER BY name'
    );
    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Tags query error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tags'
    });
  }
});

// Get projects by tag
router.get('/:tagId/projects', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT p.* FROM projects p
      JOIN project_tags pt ON p.id = pt.project_id
      WHERE pt.tag_id = ? AND p.is_active = 1
      ORDER BY p.created_at DESC
    `, [req.params.tagId]);
    
    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Tag projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch projects for tag'
    });
  }
});

module.exports = router;