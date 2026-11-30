import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'healthy',
    app: 'Techkilla SuperAdmin',
    timestamp: new Date().toISOString(),
  });
}
