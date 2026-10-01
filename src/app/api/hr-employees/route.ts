import { NextResponse } from 'next/server';
import { dbDataManager } from '@/lib/dbData';

export async function GET() {
  try {
    const employees = dbDataManager.getHREmployees();
    return NextResponse.json(employees);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch HR employees' }, { status: 500 });
  }
}
