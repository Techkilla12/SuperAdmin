import { NextResponse } from 'next/server';
import { fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';

export async function GET() {
  const { telemetryEngine } = getClusterUrls();
  const token = process.env.SUPERADMIN_API_TOKEN || '';

  const res = await fetchUpstreamJson<Record<string, unknown>>(
    `${telemetryEngine}/api/v1/admin/telemetry/stats`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );

  if (res.ok && res.data) {
    return NextResponse.json({ connected: true, ...res.data });
  }

  return NextResponse.json(
    {
      connected: false,
      timestamp: new Date().toISOString(),
      error: res.error || 'Telemetry engine unreachable',
    },
    { status: res.status >= 400 ? res.status : 503 }
  );
}
