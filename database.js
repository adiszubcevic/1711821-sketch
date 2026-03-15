const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'tankudstyr.db');

let db;

async function initDb() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS equipment (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT '',
      department TEXT DEFAULT '',
      location TEXT DEFAULT '',
      link TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS inspections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_id TEXT NOT NULL,
      type TEXT NOT NULL,
      date TEXT NOT NULL,
      next_date TEXT,
      performed_by TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      link TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
    )
  `);

  // Seed equipment if empty
  const count = db.exec("SELECT COUNT(*) as c FROM equipment")[0].values[0][0];
  if (count === 0) {
    const equipmentData = [
      ["P00001", "Staldskraber 1, SPR 910 Vario Pro, 10-2023-502455", "Staldskraber", "", "https://www.kr-maschinen.de/produkte/spaltenreiniger/"],
      ["P00002", "Staldskraber 2, SPR910 Vario Pro., 12-2022-501970", "Staldskraber", "", "https://www.kr-maschinen.de/produkte/spaltenreiniger/"],
      ["P00003", "Staldskraber 3, SPR910 Vario Pro, 10-2023-502454", "Staldskraber", "", "https://www.kr-maschinen.de/produkte/spaltenreiniger/"],
      ["P00004", "Staldskraber 4, SPR910 Vario Pro, Westermann", "Staldskraber", "", "https://www.kr-maschinen.de/produkte/spaltenreiniger/"],
      ["P00005", "Pumpe, Type J85TWSF, S97468 Varisco", "Pumpe", "", "https://www.variscopumps.com/en-int/products/self-priming-centrifugal-pumps"],
      ["P00006", "Pumpe Nord DriveStorm, Type 32-132SH/TF, 202159662-100 27177496", "Pumpe", "", "https://nordgearmotors.com/nord-sk-32-132sh-4/"],
      ["P00007", "Pumpe Desmi, Type 160/A-01, 52498-01-01", "Pumpe", "", "https://www.desmiro-clean.com/products-solutions-library/dop-160/"],
      ["P00008", "AT Renser Kent, Model 9425, 092118441", "Renser", "", ""],
      ["P00009", "Hotbox Kent, Model Hotbox 300, 08221329", "Hotbox", "", ""],
      ["P00010", "Pumpe Biltema, Vand art. 17-682, 009742207510", "Pumpe", "", "https://docs.biltema.com/v2/documents/file/sv/38e40f16-2afd-45b7-a89b-b05ae26543df"],
      ["P00011", "Pumpe Biltema, Vand art. 17-682, 009412117380", "Pumpe", "", "https://docs.biltema.com/v2/documents/file/sv/38e40f16-2afd-45b7-a89b-b05ae26543df"],
      ["P00012", "Pumpe Biltema, Vand art. 17-682, 006402207511", "Pumpe", "", "https://docs.biltema.com/v2/documents/file/sv/38e40f16-2afd-45b7-a89b-b05ae26543df"],
      ["P00013", "Hotbox Kent, model Hotbox 300 DB, 09211843", "Hotbox", "", ""],
      ["P00014", "Højtryksrenser Kent, model 9425, 09211840", "Renser", "", ""],
      ["P00015", "Skovl til Avant, 2 meter bred", "Tilbehør", "", ""],
      ["P00016", "Skovl til Avant, 80 cm bred", "Tilbehør", "", ""],
      ["P00017", "Skovl til Avant, 140 cm bred", "Tilbehør", "", ""],
      ["P00018", "Power Packs Desmi, compag DSPP 50-50 kw, 225793", "Power Pack", "", "https://www.desmiro-clean.com/products-solutions-library/power-packs/"],
      ["P00019", "Minilæsser Agri, Agrione A600 Vang Tele, M321480", "Minilæsser", "", "https://www.multione.com/"],
      ["P00020", "Gafler til Agri, PFF/Avant/950, V1872", "Tilbehør", "", ""],
      ["P00021", "Vandtankvogn", "Vogn", "", ""],
      ["P00022", "Flydestation Luft, Klinger Born, mod.nr. 02384155/4917, 172492203", "Flydestation", "", "https://www.klibo.com/"],
      ["P00023", "Trailer Brenderup, 55R-010400", "Trailer", "", "https://www.brenderup.com/dk/trailer"],
      ["P00024", "Trailer Variant, KF20Z, 86J2652.503, 2112996043", "Trailer", "", "https://www.variant.dk/"],
      ["P00025", "Ventilator 1 til tank", "Ventilator", "", ""],
      ["P00026", "Ventilator 2 til tank", "Ventilator", "", ""],
      ["P00027", "Ventilator 3 til tank", "Ventilator", "", ""],
      ["P00028", "Ventilator 4 til tank", "Ventilator", "", ""],
      ["P00029", "Ventilator 5 til tank", "Ventilator", "", ""],
      ["P00030", "Ventilator 6 til tank", "Ventilator", "", ""],
      ["P00031", "Skraber til Avant, 2 meter", "Tilbehør", "", ""],
      ["P00032", "Skraber til Avant, 2130 cm", "Tilbehør", "", ""],
      ["P00033", "Skraber til Avant, 140 cm", "Tilbehør", "", ""],
      ["P00034", "Dykpumpe 1, lille, med C-Storz", "Dykpumpe", "", ""],
      ["P00035", "Dykpumpe 2, lille, med C-Storz", "Dykpumpe", "", ""],
      ["P00036", "Dykpumpe 3, lille, med C-Storz", "Dykpumpe", "", ""],
      ["P00037", "Dykpumpe Desmi, 250 DUAL/A-01, 498089-01-02", "Dykpumpe", "", "https://www.desmiro-clean.com/products-solutions-library/dop-250-dual/"],
      ["P00038", "Pumpe Desmi, AL75 3\", Løbepumpe, LP 011", "Pumpe", "", "https://www.desmi.com/"],
      ["P00039", "Hotbox Kent, 025, 10221654", "Hotbox", "", ""],
      ["P00040", "Olieudskiller, Klasse 1, seperator system Class 1", "Olieudskiller", "", ""],
      ["P00041", "Pumpe Desmi, AL75 3\", Løbepumpe PL 007", "Pumpe", "", "https://www.desmi.com/"],
      ["P00042", "El-kedel, Caldare, Maxi 60, 17.0908, 11139672", "El-kedel", "", ""],
      ["P00043", "SMS modul, El-skab", "El-skab", "", ""],
      ["P00044", "Filter vand, Smartflow 125", "Filter", "", "https://www.filter-online.com/en/smartflow-125-h-kit-incl-filter-ac"],
      ["P00045", "Redningsbåre, Helicopter basket", "Sikkerhedsudstyr", "", ""],
      ["P00046", "Avant, M505E1BCT, 846631725", "Avant", "GOT", "https://avanttecno.com/loaders/500-series/"],
      ["P00047", "Avant, M505MBCX, 852451734", "Avant", "GOT", "https://avanttecno.com/loaders/500-series/"],
      ["P00049", "Tankprojektør 1", "Tankprojektør", "GOT", ""],
      ["P00050", "Tankprojektør 2", "Tankprojektør", "GOT", ""],
      ["P00052", "Tankprojektør 3", "Tankprojektør", "GOT", ""],
      ["P00053", "Tankprojektør 4", "Tankprojektør", "GOT", ""],
      ["P00054", "Tankprojektør 5", "Tankprojektør", "GOT", ""],
      ["P00055", "Tankprojektør 6", "Tankprojektør", "GOT", ""],
      ["P00056", "Tankprojektør 7", "Tankprojektør", "GOT", ""],
      ["P00057", "Tankprojektør 8", "Tankprojektør", "GOT", ""],
      ["P00058", "Tankprojektør 9", "Tankprojektør", "GOT", ""],
      ["P00059", "Tankcontainer nr. 1260", "Tankcontainer", "GOT", ""],
      ["P00060", "Tankcontainer nr. 02844", "Tankcontainer", "GOT", ""],
      ["P00061", "Tankcontainer nr. 9259", "Tankcontainer", "GOT", ""],
      ["P00062", "Tankcontainer nr. 052206", "Tankcontainer", "GOT", ""],
      ["P00063", "Tankcontainer nr. 94501", "Tankcontainer", "GOT", ""],
      ["P00064", "Tankcontainer nr. 105154", "Tankcontainer", "GOT", ""],
      ["P00065", "Stålramme til Tankcontainer nr. 1260", "Stålramme", "GOT", ""],
      ["P00066", "Stålramme til Tankcontainer nr. 02844", "Stålramme", "GOT", ""],
      ["P00067", "Stålramme til Tankcontainer nr. 9259", "Stålramme", "GOT", ""],
      ["P00068", "Stålramme til Tankcontainer nr. 052206", "Stålramme", "GOT", ""],
      ["P00069", "Stålramme til Tankcontainer nr. 94501", "Stålramme", "GOT", ""],
      ["P00070", "Stålramme til Tankcontainer nr. 105154", "Stålramme", "GOT", ""],
    ];

    const stmt = db.prepare("INSERT INTO equipment (id, name, category, department, link) VALUES (?, ?, ?, ?, ?)");
    for (const row of equipmentData) {
      stmt.run(row);
    }
    stmt.free();
    saveDb();
  }

  return db;
}

function saveDb() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function getDb() { return db; }

module.exports = { initDb, getDb, saveDb };
