const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticate, authorizeOrganizer } = require('../middleware/auth');

// GET /api/events — fetch all events with search, filter, sort
router.get('/', async (req, res) => {
  try {
    const { name, category, date, sort, upcoming } = req.query;

    let query = 'SELECT * FROM events WHERE 1=1';
    const params = [];

    // Search by name
    if (name) {
      query += ' AND name LIKE ?';
      params.push(`%${name}%`);
    }

    // Filter by category
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    // Filter by date (specific date)
    if (date) {
      query += ' AND DATE(schedule) = ?';
      params.push(date);
    }

    // Show only upcoming events
    if (upcoming === 'true') {
      query += ' AND schedule > NOW()';
    }

    // Sorting
    if (sort === 'latest') {
      query += ' ORDER BY schedule DESC';
    } else if (sort === 'oldest') {
      query += ' ORDER BY schedule ASC';
    } else if (sort === 'popular') {
      // Join with registrations for popularity
      query = query.replace('SELECT * FROM events', `
        SELECT e.*, COUNT(r.registration_id) AS registration_count
        FROM events e
        LEFT JOIN registrations r ON e.event_id = r.event_id
      `);
      query += ' GROUP BY e.event_id ORDER BY registration_count DESC';
    } else {
      query += ' ORDER BY event_id ASC';
    }

    const [events] = await db.query(query, params);
    res.json({ success: true, count: events.length, events });
  } catch (err) {
    console.error('Events fetch error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch events.', error: err.message });
  }
});

// GET /api/events/:id — single event details
router.get('/:id', async (req, res) => {
  try {
    const [events] = await db.query('SELECT * FROM events WHERE event_id = ?', [req.params.id]);
    if (events.length === 0) return res.status(404).json({ success: false, message: 'Event not found.' });
    res.json({ success: true, event: events[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch event.' });
  }
});

// POST /api/events — create event (organizer only)
router.post('/', authorizeOrganizer, async (req, res) => {
  const { name, category, description, rules, schedule, venue, prize } = req.body;

  if (!name || !category || !description || !rules || !schedule || !venue) {
    return res.status(400).json({ success: false, message: 'All required fields must be filled.' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO events (name, category, description, rules, schedule, venue, prize) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, category, description, rules, schedule, venue, prize || null]
    );
    res.status(201).json({ success: true, message: 'Event created successfully.', event_id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to create event.', error: err.message });
  }
});

// PUT /api/events/:id — update event (organizer only)
router.put('/:id', authorizeOrganizer, async (req, res) => {
  const { name, category, description, rules, schedule, venue, prize } = req.body;

  try {
    const [result] = await db.query(
      'UPDATE events SET name=?, category=?, description=?, rules=?, schedule=?, venue=?, prize=? WHERE event_id=?',
      [name, category, description, rules, schedule, venue, prize || null, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Event not found.' });
    res.json({ success: true, message: 'Event updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update event.', error: err.message });
  }
});

// DELETE /api/events/:id — delete event (organizer only)
router.delete('/:id', authorizeOrganizer, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM events WHERE event_id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Event not found.' });
    res.json({ success: true, message: 'Event deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete event.' });
  }
});

module.exports = router;