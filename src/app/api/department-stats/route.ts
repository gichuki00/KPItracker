import { NextResponse } from 'next/server';
import { dbDataManager } from '@/lib/dbData';

export async function GET() {
  try {
    const stats = dbDataManager.getDepartmentStats();
    return NextResponse.json(stats);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch department stats' }, { status: 500 });
  }
}
