const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticate, authorizeOrganizer } = require('../middleware/auth');
const { validateQuery } = require('../middleware/validate');

// POST /api/queries — submit a query (authenticated or anonymous with rate limiting)
router.post('/', authenticate, validateQuery, async (req, res) => {
  const { question } = req.body;
  const user_id = req.user.user_id;

  try {
    // Simple spam check: limit 5 pending queries per user
    const [pending] = await db.query(
      "SELECT COUNT(*) AS count FROM queries WHERE user_id = ? AND status = 'pending'",
      [user_id]
    );
    if (pending[0].count >= 5) {
      return res.status(429).json({
        success: false,
        message: 'You have too many pending queries. Please wait for existing ones to be resolved.'
      });
    }

    const [result] = await db.query(
      'INSERT INTO queries (user_id, question) VALUES (?, ?)',
      [user_id, question.trim()]
    );

    res.status(201).json({
      success: true,
      message: 'Query submitted successfully. We will respond within 24 hours.',
      query_id: result.insertId
    });
  } catch (err) {
    console.error('Query submit error:', err);
    res.status(500).json({ success: false, message: 'Failed to submit query.', error: err.message });
  }
});

// GET /api/queries/my — get own queries (authenticated)
router.get('/my', authenticate, async (req, res) => {
  try {
    const [queries] = await db.query(
      'SELECT query_id, question, response, status, created_at FROM queries WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.user_id]
    );
    res.json({ success: true, count: queries.length, queries });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch queries.' });
  }
});

// GET /api/queries — all queries (organizer only)
router.get('/', authorizeOrganizer, async (req, res) => {
  try {
    const { status } = req.query;
    let query = `SELECT q.*, u.name AS user_name, u.email AS user_email, u.college
                 FROM queries q
                 LEFT JOIN users u ON q.user_id = u.user_id
                 WHERE 1=1`;
    const params = [];

    if (status === 'pending' || status === 'resolved') {
      query += ' AND q.status = ?';
      params.push(status);
    }

    query += ' ORDER BY q.created_at DESC';

    const [queries] = await db.query(query, params);
    res.json({ success: true, count: queries.length, queries });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch queries.' });
  }
});

// PUT /api/queries/:id/respond — organizer responds to a query
router.put('/:id/respond', authorizeOrganizer, async (req, res) => {
  const { response } = req.body;

  if (!response || response.trim().length < 2) {
    return res.status(400).json({ success: false, message: 'Response text is required.' });
  }

  try {
    const [result] = await db.query(
      "UPDATE queries SET response = ?, status = 'resolved' WHERE query_id = ?",
      [response.trim(), req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Query not found.' });
    }
    res.json({ success: true, message: 'Query responded to successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to respond to query.' });
  }
});

// DELETE /api/queries/:id — delete a query (own or organizer)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    let result;
    if (req.user.role === 'organizer') {
      [result] = await db.query('DELETE FROM queries WHERE query_id = ?', [req.params.id]);
    } else {
      [result] = await db.query(
        'DELETE FROM queries WHERE query_id = ? AND user_id = ?',
        [req.params.id, req.user.user_id]
      );
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Query not found.' });
    }
    res.json({ success: true, message: 'Query deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete query.' });
  }
});

module.exports = router;