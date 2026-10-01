import { getDatabase } from './db-server';
import { KPIData, KPICategory, HREmployee } from '@/types';

export const dbDataManager = {
  // User operations
  getUsers() {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM users');
    return stmt.all() as Array<{ id: string; username: string; role: string }>;
  },

  login(username: string, password: string) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
    const user = stmt.get(username) as { id: string; username: string; role: string } | undefined;
    
    // Simple password check (in production, use proper authentication)
    if (user && password === 'password') {
      return user;
    }
    return null;
  },

  // Category operations
  getCategories(): KPICategory[] {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM kpi_categories');
    return stmt.all() as KPICategory[];
  },

  // KPI operations
  getKPIData(): KPIData[] {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM kpi_data ORDER BY created_at DESC');
    return stmt.all() as KPIData[];
  },

  addKPI(data: Omit<KPIData, 'id'>): KPIData {
    const db = getDatabase();
    const id = Date.now().toString();
    const stmt = db.prepare(`
      INSERT INTO kpi_data (id, title, value, target, category, date, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, data.title, data.value, data.target, data.category, data.date, data.createdBy);
    return { ...data, id };
  },

  updateKPI(id: string, data: Partial<KPIData>): KPIData | null {
    const db = getDatabase();
    const updates: string[] = [];
    const values: any[] = [];

    if (data.title !== undefined) {
      updates.push('title = ?');
      values.push(data.title);
    }
    if (data.value !== undefined) {
      updates.push('value = ?');
      values.push(data.value);
    }
    if (data.target !== undefined) {
      updates.push('target = ?');
      values.push(data.target);
    }
    if (data.category !== undefined) {
      updates.push('category = ?');
      values.push(data.category);
    }

    if (updates.length === 0) return null;

    values.push(id);
    const stmt = db.prepare(`UPDATE kpi_data SET ${updates.join(', ')} WHERE id = ?`);
    stmt.run(...values);

    const selectStmt = db.prepare('SELECT * FROM kpi_data WHERE id = ?');
    return selectStmt.get(id) as KPIData | null;
  },

  deleteKPI(id: string): boolean {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM kpi_data WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  },

  getKPIByCategory(category: string): KPIData[] {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM kpi_data WHERE category = ?');
    return stmt.all(category) as KPIData[];
  },

  getKPISummary() {
    const db = getDatabase();
    const categories = this.getCategories();
    
    return categories.map(category => {
      const stmt = db.prepare('SELECT SUM(value) as totalValue, SUM(target) as totalTarget, COUNT(*) as count FROM kpi_data WHERE category = ?');
      const result = stmt.get(category.name) as { totalValue: number; totalTarget: number; count: number } | undefined;
      
      const totalValue = result?.totalValue || 0;
      const totalTarget = result?.totalTarget || 0;
      const achievement = totalTarget > 0 ? (totalValue / totalTarget) * 100 : 0;
      
      return {
        category: category.name,
        color: category.color,
        totalValue,
        totalTarget,
        achievement,
        count: result?.count || 0,
      };
    });
  },

  // HR Employee operations
  getHREmployees(): HREmployee[] {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM hr_employees');
    return stmt.all() as HREmployee[];
  },

  insertHREmployee(employee: HREmployee): void {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO hr_employees (
        employee_number, emp_no, attrition, department, job_role, age, gender,
        marital_status, education_field, education, monthly_income, daily_rate,
        hourly_rate, job_satisfaction, environment_satisfaction, relationship_satisfaction,
        work_life_balance, performance_rating, years_at_company, years_in_current_role,
        total_working_years, training_times_last_year, percent_salary_hike, over_time, business_travel
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      employee.EmployeeNumber,
      employee.emp_no,
      employee.Attrition,
      employee.Department,
      employee.JobRole,
      employee.Age,
      employee.Gender,
      employee.MaritalStatus,
      employee.EducationField,
      employee.Education,
      employee.MonthlyIncome,
      employee.DailyRate,
      employee.HourlyRate,
      employee.JobSatisfaction,
      employee.EnvironmentSatisfaction,
      employee.RelationshipSatisfaction,
      employee.WorkLifeBalance,
      employee.PerformanceRating,
      employee.YearsAtCompany,
      employee.YearsInCurrentRole,
      employee.TotalWorkingYears,
      employee.TrainingTimesLastYear,
      employee.PercentSalaryHike,
      employee.OverTime,
      employee.BusinessTravel
    );
  },

  clearHREmployees(): void {
    const db = getDatabase();
    db.prepare('DELETE FROM hr_employees').run();
  },

  getDepartmentStats() {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT 
        department,
        COUNT(*) as totalEmployees,
        SUM(CASE WHEN attrition = 'Yes' THEN 1 ELSE 0 END) as attritionCount,
        AVG(monthly_income) as avgIncome,
        AVG(job_satisfaction) as avgSatisfaction
      FROM hr_employees
      GROUP BY department
    `);
    return stmt.all() as Array<{
      department: string;
      totalEmployees: number;
      attritionCount: number;
      avgIncome: number;
      avgSatisfaction: number;
    }>;
  },
};
