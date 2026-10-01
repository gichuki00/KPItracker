import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'kpi-tracker.db');

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

let db: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initializeDatabase();
  }
  return db;
}

function initializeDatabase() {
  const database = getDatabase();

  // Users table
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'user'))
    )
  `);

  // KPI Categories table
  database.exec(`
    CREATE TABLE IF NOT EXISTS kpi_categories (
      name TEXT PRIMARY KEY,
      color TEXT NOT NULL
    )
  `);

  // KPI Data table
  database.exec(`
    CREATE TABLE IF NOT EXISTS kpi_data (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      value REAL NOT NULL,
      target REAL NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL,
      created_by TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category) REFERENCES kpi_categories(name),
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // HR Employees table
  database.exec(`
    CREATE TABLE IF NOT EXISTS hr_employees (
      employee_number INTEGER PRIMARY KEY,
      emp_no TEXT UNIQUE NOT NULL,
      attrition TEXT NOT NULL,
      department TEXT NOT NULL,
      job_role TEXT NOT NULL,
      age INTEGER NOT NULL,
      gender TEXT NOT NULL,
      marital_status TEXT NOT NULL,
      education_field TEXT NOT NULL,
      education TEXT NOT NULL,
      monthly_income REAL NOT NULL,
      daily_rate REAL NOT NULL,
      hourly_rate REAL NOT NULL,
      job_satisfaction INTEGER NOT NULL,
      environment_satisfaction INTEGER NOT NULL,
      relationship_satisfaction INTEGER NOT NULL,
      work_life_balance INTEGER NOT NULL,
      performance_rating INTEGER NOT NULL,
      years_at_company INTEGER NOT NULL,
      years_in_current_role INTEGER NOT NULL,
      total_working_years INTEGER NOT NULL,
      training_times_last_year INTEGER NOT NULL,
      percent_salary_hike REAL NOT NULL,
      over_time TEXT NOT NULL,
      business_travel TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Insert default users if they don't exist
  const userCount = database.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    const insertUser = database.prepare('INSERT INTO users (id, username, role) VALUES (?, ?, ?)');
    insertUser.run('1', 'admin', 'admin');
    insertUser.run('2', 'user', 'user');
  }

  // Insert default HR categories if they don't exist
  const categoryCount = database.prepare('SELECT COUNT(*) as count FROM kpi_categories').get() as { count: number };
  if (categoryCount.count === 0) {
    const insertCategory = database.prepare('INSERT INTO kpi_categories (name, color) VALUES (?, ?)');
    const categories = [
      { name: 'Attrition', color: '#ef4444' },
      { name: 'Recruitment', color: '#3b82f6' },
      { name: 'Training', color: '#10b981' },
      { name: 'Compensation', color: '#f59e0b' },
      { name: 'Performance', color: '#8b5cf6' },
      { name: 'Engagement', color: '#ec4899' },
    ];
    categories.forEach(cat => insertCategory.run(cat.name, cat.color));
  }
}

export function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}
