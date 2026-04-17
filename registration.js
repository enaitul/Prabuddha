const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticate, authorizeOrganizer } = require('../middleware/auth');

// POST /api/registrations — register for an event (authenticated)
router.post('/', authenticate, async (req, res) => {
  const { event_id } = req.body;
  const user_id = req.user.user_id;

  if (!event_id) {
    return res.status(400).json({ success: false, message: 'event_id is required.' });
  }

  try {
    // Check event exists
    const [events] = await db.query('SELECT * FROM events WHERE event_id = ?', [event_id]);
    if (events.length === 0) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    // Check duplicate registration
    const [existing] = await db.query(
      'SELECT registration_id FROM registrations WHERE user_id = ? AND event_id = ?',
      [user_id, event_id]
    );
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'You are already registered for this event.' });
    }

    // Insert registration
    const [result] = await db.query(
      'INSERT INTO registrations (user_id, event_id) VALUES (?, ?)',
      [user_id, event_id]
    );

    res.status(201).json({
      success: true,
      message: `Successfully registered for ${events[0].name}!`,
      registration_id: result.insertId
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ success: false, message: 'Registration failed.', error: err.message });
  }
});

// GET /api/registrations/my — get my registrations (authenticated)
router.get('/my', authenticate, async (req, res) => {
  try {
    const [registrations] = await db.query(
      `SELECT r.registration_id, r.timestamp, e.name, e.category, e.schedule, e.venue, e.prize
       FROM registrations r
       JOIN events e ON r.event_id = e.event_id
       WHERE r.user_id = ?
       ORDER BY r.timestamp DESC`,
      [req.user.user_id]
    );
    res.json({ success: true, count: registrations.length, registrations });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch registrations.' });
  }
});

// GET /api/registrations/event/:event_id — all participants for an event (organizer only)
router.get('/event/:event_id', authorizeOrganizer, async (req, res) => {
  try {
    const [participants] = await db.query(
      `SELECT u.user_id, u.name, u.email, u.phone, u.college, u.year, r.timestamp
       FROM registrations r
       JOIN users u ON r.user_id = u.user_id
       WHERE r.event_id = ?
       ORDER BY r.timestamp ASC`,
      [req.params.event_id]
    );
    res.json({ success: true, count: participants.length, participants });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch participants.' });
  }
});

// DELETE /api/registrations/:registration_id — cancel registration (own only)
router.delete('/:registration_id', authenticate, async (req, res) => {
  try {
    const [result] = await db.query(
      'DELETE FROM registrations WHERE registration_id = ? AND user_id = ?',
      [req.params.registration_id, req.user.user_id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Registration not found or not yours.' });
    }
    res.json({ success: true, message: 'Registration cancelled successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to cancel registration.' });
  }
});

module.exports = router;