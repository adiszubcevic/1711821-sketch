const express = require('express');
const path = require('path');
const fs = require('fs');
const { initDb, getDb, saveDb } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/docs', express.static(path.join(__dirname, 'Tankcontainer')));
app.use('/docs/Kompressor', express.static(path.join(__dirname, 'Kompressor')));

// Helper: run query and return array of objects
function queryAll(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows[0] || null;
}

function run(sql, params = []) {
  const db = getDb();
  db.run(sql, params);
  saveDb();
}

// === EQUIPMENT ROUTES ===
app.get('/api/equipment', (req, res) => {
  const rows = queryAll(`
    SELECT e.*,
      (SELECT COUNT(*) FROM inspections i WHERE i.equipment_id = e.id) as inspection_count,
      (SELECT MIN(i.next_date) FROM inspections i WHERE i.equipment_id = e.id AND i.next_date IS NOT NULL AND i.next_date != '') as next_inspection
    FROM equipment e
    ORDER BY e.id
  `);
  res.json(rows);
});

app.get('/api/equipment/:id', (req, res) => {
  const eq = queryOne('SELECT * FROM equipment WHERE id = ?', [req.params.id]);
  if (!eq) return res.status(404).json({ error: 'Ikke fundet' });
  eq.inspections = queryAll('SELECT * FROM inspections WHERE equipment_id = ? ORDER BY date DESC', [req.params.id]);
  eq.documents = queryAll('SELECT * FROM documents WHERE equipment_id = ? ORDER BY created_at DESC', [req.params.id]);
  res.json(eq);
});

app.put('/api/equipment/:id', (req, res) => {
  const { name, category, department, location, link, notes } = req.body;
  run(`UPDATE equipment SET name = ?, category = ?, department = ?, location = ?, link = ?, notes = ?, updated_at = datetime('now') WHERE id = ?`,
    [name, category, department, location || '', link || '', notes || '', req.params.id]);
  res.json({ success: true });
});

// === INSPECTION ROUTES ===
app.post('/api/inspections', (req, res) => {
  const { equipment_id, type, date, next_date, performed_by, notes } = req.body;
  run(`INSERT INTO inspections (equipment_id, type, date, next_date, performed_by, notes) VALUES (?, ?, ?, ?, ?, ?)`,
    [equipment_id, type, date, next_date || null, performed_by || '', notes || '']);
  const last = queryOne('SELECT last_insert_rowid() as id');
  res.json({ id: last?.id, success: true });
});

app.delete('/api/inspections/:id', (req, res) => {
  run('DELETE FROM inspections WHERE id = ?', [parseInt(req.params.id)]);
  res.json({ success: true });
});

// === DOCUMENT ROUTES ===
app.post('/api/documents', (req, res) => {
  const { equipment_id, title, description, link } = req.body;
  run(`INSERT INTO documents (equipment_id, title, description, link) VALUES (?, ?, ?, ?)`,
    [equipment_id, title, description || '', link || '']);
  const last = queryOne('SELECT last_insert_rowid() as id');
  res.json({ id: last?.id, success: true });
});

app.delete('/api/documents/:id', (req, res) => {
  run('DELETE FROM documents WHERE id = ?', [parseInt(req.params.id)]);
  res.json({ success: true });
});

// === IMAGE UPLOAD ===
app.post('/api/equipment/:id/image', (req, res) => {
  const id = req.params.id;
  const chunks = [];
  req.on('data', chunk => chunks.push(chunk));
  req.on('end', () => {
    const buffer = Buffer.concat(chunks);
    const contentType = req.headers['content-type'] || '';
    let ext = 'jpg';
    if (contentType.includes('png')) ext = 'png';
    else if (contentType.includes('webp')) ext = 'webp';
    else if (contentType.includes('gif')) ext = 'gif';
    const imgDir = path.join(__dirname, 'public', 'images', 'equipment');
    // Remove old images for this equipment
    try {
      const existing = fs.readdirSync(imgDir).filter(f => f.startsWith(id + '.'));
      existing.forEach(f => fs.unlinkSync(path.join(imgDir, f)));
    } catch(e) {}
    const filePath = path.join(imgDir, `${id}.${ext}`);
    fs.writeFileSync(filePath, buffer);
    res.json({ success: true, image: `/images/equipment/${id}.${ext}` });
  });
});

app.get('/api/equipment/:id/image', (req, res) => {
  const id = req.params.id;
  const imgDir = path.join(__dirname, 'public', 'images', 'equipment');
  try {
    const files = fs.readdirSync(imgDir).filter(f => f.startsWith(id + '.'));
    if (files.length > 0) {
      return res.json({ image: `/images/equipment/${files[0]}` });
    }
  } catch(e) {}
  res.json({ image: null });
});

// === STATS ===
app.get('/api/stats', (req, res) => {
  const total = queryOne('SELECT COUNT(*) as c FROM equipment').c;
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysLater = new Date();
  thirtyDaysLater.setDate(thirtyDaysLater.getDate() + 100);
  const thirtyStr = thirtyDaysLater.toISOString().split('T')[0];

  const withInspections = queryAll(`
    SELECT e.id, MIN(i.next_date) as next_date
    FROM equipment e
    JOIN inspections i ON i.equipment_id = e.id
    WHERE i.next_date IS NOT NULL AND i.next_date != ''
    GROUP BY e.id
  `);

  let ok = 0, warning = 0, danger = 0;
  for (const row of withInspections) {
    if (row.next_date < today) danger++;
    else if (row.next_date <= thirtyStr) warning++;
    else ok++;
  }
  const none = total - withInspections.length;

  const lovpligtigt = queryOne("SELECT COUNT(*) as c FROM equipment WHERE notes LIKE 'EFTERSYN:LOVPLIGTIGT%'").c;
  const ingenKrav = queryOne("SELECT COUNT(*) as c FROM equipment WHERE notes LIKE 'EFTERSYN:INGEN%'").c;
  const vurder = queryOne("SELECT COUNT(*) as c FROM equipment WHERE notes LIKE 'EFTERSYN:VURDER%'").c;

  res.json({ total, ok, warning, danger, none, lovpligtigt, ingenKrav, vurder });
});

app.get('/udstyr/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'udstyr.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server after DB init
initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`Tankudstyr app kører på http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Database fejl:', err);
  process.exit(1);
});
