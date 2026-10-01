import { NextResponse } from 'next/server';
import { dbDataManager } from '@/lib/dbData';

export async function GET() {
  try {
    const categories = dbDataManager.getCategories();
    return NextResponse.json(categories);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
  }
}
