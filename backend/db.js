const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');

// Automatically create the initial table on startup
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    course TEXT NOT NULL,
    specialization TEXT DEFAULT '',
    graduation_year INTEGER,
    skills TEXT DEFAULT '',
    preferred_sector TEXT DEFAULT 'Any',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Seed 2 sample rows if the table is empty
const { count } = db.prepare('SELECT COUNT(*) AS count FROM items').get();
if (count === 0) {
  const insert = db.prepare(`
    INSERT INTO items (title, course, specialization, graduation_year, skills, preferred_sector)
    VALUES (@title, @course, @specialization, @graduation_year, @skills, @preferred_sector)
  `);

  const seedRows = [
    {
      title: 'B.Tech CSE - Software & Cloud Track',
      course: 'B.Tech / B.E.',
      specialization: 'Computer Science & Engineering',
      graduation_year: 2026,
      skills: 'Python, JavaScript, React, SQL, Data Structures',
      preferred_sector: 'Private / IT'
    },
    {
      title: 'MBA Finance - Investment & Banking Track',
      course: 'MBA / PGDM',
      specialization: 'Finance',
      graduation_year: 2025,
      skills: 'Financial Modeling, Excel, Valuation, SQL',
      preferred_sector: 'Banking & Finance'
    }
  ];

  const insertMany = db.transaction((rows) => {
    for (const row of rows) {
      insert.run(row);
    }
  });

  insertMany(seedRows);
}

module.exports = db;
