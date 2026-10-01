import { NextRequest, NextResponse } from 'next/server';
import { dbDataManager } from '@/lib/dbData';
import { getDatabase } from '@/lib/db-server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { kpis, employees } = body;
    
    // Clear existing KPI data
    const db = getDatabase();
    db.prepare('DELETE FROM kpi_data').run();
    
    // Add KPIs
    kpis.forEach((kpi: any) => {
      dbDataManager.addKPI(kpi);
    });
    
    // Clear and insert employees
    if (employees && employees.length > 0) {
      dbDataManager.clearHREmployees();
      employees.forEach((emp: any) => {
        dbDataManager.insertHREmployee(emp);
      });
    }
    
    return NextResponse.json({ success: true, count: kpis.length });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to bulk insert KPIs' }, { status: 500 });
  }
}
