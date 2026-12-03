import { NextResponse } from 'next/server';
import { createTelemetryEphemeralToken } from '@/lib/auth';

export async function GET() {
  const baseWs = process.env.NEXT_PUBLIC_TELEMETRY_WS_URL || '';
  const token = await createTelemetryEphemeralToken();
  if (!baseWs) {
    return NextResponse.json({ wsUrl: '' });
  }
  const sep = baseWs.includes('?') ? '&' : '?';
  const wsUrl = token ? `${baseWs}${sep}token=${encodeURIComponent(token)}` : baseWs;
  return NextResponse.json({ wsUrl });
}
