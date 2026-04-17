const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authorizeOrganizer } = require('../middleware/auth');

// All admin routes require organizer role
router.use(authorizeOrganizer);

// GET /api/admin/dashboard — summary stats
router.get('/dashboard', async (req, res) => {
  try {
    const [[{ total_users }]] = await db.query('SELECT COUNT(*) AS total_users FROM users WHERE role = "participant"');
    const [[{ total_events }]] = await db.query('SELECT COUNT(*) AS total_events FROM events');
    const [[{ total_registrations }]] = await db.query('SELECT COUNT(*) AS total_registrations FROM registrations');
    const [[{ pending_queries }]] = await db.query("SELECT COUNT(*) AS pending_queries FROM queries WHERE status = 'pending'");
    const [[{ resolved_queries }]] = await db.query("SELECT COUNT(*) AS resolved_queries FROM queries WHERE status = 'resolved'");

    // Most popular events
    const [popular_events] = await db.query(`
      SELECT e.name, e.category, COUNT(r.registration_id) AS registrations
      FROM events e
      LEFT JOIN registrations r ON e.event_id = r.event_id
      GROUP BY e.event_id
      ORDER BY registrations DESC
      LIMIT 5
    `);

    // Recent registrations
    const [recent_registrations] = await db.query(`
      SELECT u.name, u.college, e.name AS event_name, r.timestamp
      FROM registrations r
      JOIN users u ON r.user_id = u.user_id
      JOIN events e ON r.event_id = e.event_id
      ORDER BY r.timestamp DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      stats: {
        total_users,
        total_events,
        total_registrations,
        pending_queries,
        resolved_queries
      },
      popular_events,
      recent_registrations
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ success: false, message: 'Failed to load dashboard.', error: err.message });
  }
});

// GET /api/admin/users — all users
router.get('/users', async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT user_id, name, email, phone, college, year, role FROM users ORDER BY user_id DESC'
    );
    res.json({ success: true, count: users.length, users });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch users.' });
  }
});

// DELETE /api/admin/users/:id — remove a user
router.delete('/users/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM users WHERE user_id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, message: 'User deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete user.' });
  }
});

module.exports = router;