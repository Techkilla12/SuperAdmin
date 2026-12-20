import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    app: 'Techkilla SuperAdmin',
    version: '1.0.0',
    node: process.version,
    env: process.env.NODE_ENV ?? 'development',
  });
}
