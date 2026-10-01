# KPI Tracker - Database Integration Guide

## 🎉 What's New

Your KPI tracker now uses **SQLite database** for persistent data storage instead of localStorage. This provides:

- ✅ Persistent data storage (survives browser cache clearing)
- ✅ Better performance for large datasets
- ✅ SQL querying capabilities
- ✅ Data integrity with foreign key constraints
- ✅ Easy backup and migration

---

## 📊 Database Schema

### Tables Created:

1. **users** - User authentication data
   - id, username, role (admin/user)

2. **kpi_categories** - KPI category definitions
   - name, color

3. **kpi_data** - KPI metrics
   - id, title, value, target, category, date, created_by
   - Foreign keys to kpi_categories and users

4. **hr_employees** - HR employee data
   - Full employee record with all HR fields
   - Used for analytics and KPI generation

---

## 🗄️ Database Location

The SQLite database file is located at:
```
C:\Users\Justin\Downloads\kpi-tracker\data\kpi-tracker.db
```

- **Database file**: `kpi-tracker.db`
- **WAL files**: `kpi-tracker.db-shm`, `kpi-tracker.db-wal` (for performance)
- **Location**: `data/` folder in project root

**Note**: The database files are excluded from Git (see `.gitignore`)

---

## 🔧 API Endpoints

New API routes have been created for database operations:

### KPI Operations
- `GET /api/kpi` - Fetch all KPIs
- `POST /api/kpi` - Add new KPI
- `DELETE /api/kpi?id={id}` - Delete KPI
- `POST /api/kpi/bulk` - Bulk insert KPIs and employees

### Categories
- `GET /api/categories` - Fetch all categories

### HR Data
- `GET /api/hr-employees` - Fetch all HR employees
- `GET /api/department-stats` - Fetch department statistics

---

## 📥 Dataset Sources

Here are the best places to find more datasets for your KPI tracker:

### 1. **Kaggle** (Recommended)
- URL: https://www.kaggle.com/datasets
- Examples:
  - HR Analytics datasets
  - Sales forecasting data
  - Customer churn prediction
  - Financial performance metrics
  - Operational efficiency data

### 2. **Google Dataset Search**
- URL: https://datasetsearch.research.google.com/
- Wide variety of datasets across all domains

### 3. **UCI Machine Learning Repository**
- URL: https://archive.ics.uci.edu/ml/
- Academic datasets, clean and well-documented

### 4. **Data.gov**
- URL: https://data.gov/
- US government datasets (economic, demographic, health)

### 5. **World Bank Open Data**
- URL: https://data.worldbank.org/
- Economic indicators, country-level metrics

### 6. **Amazon AWS Open Data**
- URL: https://registry.opendata.aws/
- Cloud-hosted public datasets

---

## 🔄 How to Add New Datasets

### Step 1: Download Dataset
Download your dataset (CSV, Excel, JSON) from any of the sources above.

### Step 2: Convert to JSON
If your dataset is in Excel or CSV format, convert it to JSON:

**For Excel files:**
```bash
# Install converter script
cd kpi-tracker/scripts
node convert-excel.js
```

Update `scripts/convert-excel.js` to point to your dataset file.

### Step 3: Update Types
Add your dataset structure to `src/types/index.ts`:

```typescript
export interface YourDataset {
  field1: string;
  field2: number;
  // ... add your fields
}
```

### Step 4: Create Data Loader
Create a new data manager in `src/lib/yourData.ts` similar to `hrData.ts`:

```typescript
export const yourDataManager = {
  async loadYourData(): Promise<YourDataset[]> {
    const response = await fetch('/your-data.json');
    return await response.json();
  },
  
  transformToKPIs(data: YourDataset[]): KPIData[] {
    // Transform your data into KPIs
    // Return array of KPI objects
  },
};
```

### Step 5: Add Database Table
Update `src/lib/db-server.ts` to add a new table for your data:

```typescript
database.exec(`
  CREATE TABLE IF NOT EXISTS your_data (
    id INTEGER PRIMARY KEY,
    field1 TEXT NOT NULL,
    field2 REAL NOT NULL,
    -- ... add your fields
  )
`);
```

### Step 6: Update Admin Dashboard
Add UI elements in `src/app/admin/page.tsx` to:
- Load your dataset
- Generate KPIs from it
- Display your data

### Step 7: Update User Dashboard
Add visualizations in `src/app/dashboard/page.tsx` for your data.

---

## 🧪 Testing the Database Integration

### Test Login
1. Go to http://localhost:3001
2. Login with: `admin` / `password`
3. You should be redirected to admin dashboard

### Test HR Data Integration
1. In admin dashboard, click "Load HR Dataset"
2. Click "Generate KPIs from HR Data"
3. View generated KPIs in the table
4. Logout and login as user
5. View HR Analytics tab in dashboard

### Test Database Persistence
1. Add some KPIs manually
2. Stop the dev server
3. Clear browser cache
4. Restart dev server
5. Your KPIs should still be there (stored in database)

---

## 🛠️ Database Management

### View Database Contents
You can use SQLite tools to view your database:

**Option 1: DB Browser for SQLite** (GUI)
- Download: https://sqlitebrowser.org/
- Open: `data/kpi-tracker.db`

**Option 2: Command Line**
```bash
cd C:\Users\Justin\Downloads\kpi-tracker\data
sqlite3 kpi-tracker.db
.tables
SELECT * FROM kpi_data;
```

### Backup Database
```bash
# Copy the database file
cp data/kpi-tracker.db data/kpi-tracker-backup.db
```

### Reset Database
```bash
# Delete database file (will be recreated on next run)
rm data/kpi-tracker.db
```

---

## 📝 Migration from localStorage

The application has been migrated from localStorage to SQLite database:

**What changed:**
- ❌ Removed `src/lib/data.ts` (localStorage manager)
- ✅ Added `src/lib/db-server.ts` (SQLite connection)
- ✅ Added `src/lib/dbData.ts` (Database operations)
- ✅ Added API routes for CRUD operations
- ✅ Updated admin and user dashboards to use API

**Data migration:**
- Old localStorage data is not automatically migrated
- New data will be stored in SQLite database
- To migrate old data, you would need to export from localStorage and import via API

---

## 🚀 Next Steps

1. **Test the application** with the new database
2. **Add more datasets** from the sources listed above
3. **Customize categories** in the database for your specific use case
4. **Create custom KPIs** based on your business metrics
5. **Deploy** to production (database file will need to be handled appropriately)

---

## 💡 Tips

- The database is file-based, so it's easy to backup and migrate
- SQLite is perfect for small to medium-sized applications
- For production with multiple users, consider PostgreSQL or MySQL
- Always backup your database before making major changes
- Use the API endpoints for all data operations to ensure consistency

---

## 📞 Support

If you encounter any issues:
1. Check the database file exists in `data/` folder
2. Verify the Next.js dev server is running
3. Check browser console for errors
4. Ensure all API routes are working correctly
