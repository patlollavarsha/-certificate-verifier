const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const QRCode = require('qrcode');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static('public'));

// Connect to (or create) the database file
const db = new sqlite3.Database('./certificates.db');

// Create the certificates table if it doesn't exist
db.run(`
  CREATE TABLE IF NOT EXISTS certificates (
    id TEXT PRIMARY KEY,
    studentName TEXT,
    courseName TEXT,
    issueDate TEXT,
    issuer TEXT
  )
`);

// ROUTE 1: Issue a new certificate
app.post('/api/issue', (req, res) => {
  const { id, studentName, courseName, issueDate, issuer } = req.body;

  db.run(
    `INSERT INTO certificates (id, studentName, courseName, issueDate, issuer) VALUES (?, ?, ?, ?, ?)`,
    [id, studentName, courseName, issueDate, issuer],
    async (err) => {
      if (err) {
        return res.status(400).json({ error: 'Certificate ID already exists or invalid data.' });
      }

      // Generate a QR code that links to the verification page for this certificate
      const verifyUrl = `http://localhost:3000/verify.html?id=${id}`;
      const qrDataUrl = await QRCode.toDataURL(verifyUrl);

      res.json({ message: 'Certificate issued!', qrCode: qrDataUrl, verifyUrl });
    }
  );
});

// ROUTE 2: Verify a certificate by ID
app.get('/api/verify/:id', (req, res) => {
  const { id } = req.params;

  db.get(`SELECT * FROM certificates WHERE id = ?`, [id], (err, row) => {
    if (row) {
      res.json({ valid: true, certificate: row });
    } else {
      res.json({ valid: false });
    }
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});