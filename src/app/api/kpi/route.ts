import { NextRequest, NextResponse } from 'next/server';
import { dbDataManager } from '@/lib/dbData';

export async function GET() {
  try {
    const kpiData = dbDataManager.getKPIData();
    return NextResponse.json(kpiData);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch KPI data' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const newKPI = dbDataManager.addKPI(body);
    return NextResponse.json(newKPI, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to add KPI' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }
    
    const success = dbDataManager.deleteKPI(id);
    if (success) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: 'KPI not found' }, { status: 404 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete KPI' }, { status: 500 });
  }
}
