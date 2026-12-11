const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Fetch all records ordered by newest first
app.get('/api/items', (req, res) => {
  const items = db.prepare('SELECT * FROM items ORDER BY id DESC').all();
  res.json(items);
});

// Create a new record
app.post('/api/items', (req, res) => {
  const {
    title,
    course,
    specialization = '',
    graduation_year = null,
    skills = '',
    preferred_sector = 'Any'
  } = req.body || {};

  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'title is required and must be a non-empty string' });
  }

  if (!course || typeof course !== 'string' || !course.trim()) {
    return res.status(400).json({ error: 'course is required and must be a non-empty string' });
  }

  const parsedYear =
    graduation_year !== null && graduation_year !== undefined && graduation_year !== ''
      ? Number(graduation_year)
      : null;

  if (parsedYear !== null && !Number.isInteger(parsedYear)) {
    return res.status(400).json({ error: 'graduation_year must be an integer' });
  }

  const info = db
    .prepare(
      `INSERT INTO items (title, course, specialization, graduation_year, skills, preferred_sector)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      title.trim(),
      course.trim(),
      typeof specialization === 'string' ? specialization.trim() : '',
      parsedYear,
      typeof skills === 'string' ? skills.trim() : '',
      typeof preferred_sector === 'string' && preferred_sector.trim() ? preferred_sector.trim() : 'Any'
    );

  const created = db.prepare('SELECT * FROM items WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(created);
});

// Delete a record by ID
app.delete('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid item id' });
  }

  const info = db.prepare('DELETE FROM items WHERE id = ?').run(id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Item not found' });
  }

  res.json({ deleted: true, id });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
