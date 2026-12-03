import { NextResponse } from 'next/server';
import { fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';

export async function GET() {
  const { telemetryEngine } = getClusterUrls();
  const token = process.env.SUPERADMIN_API_TOKEN || '';

  const res = await fetchUpstreamJson<{ incidents: unknown[] }>(
    `${telemetryEngine}/api/v1/admin/telemetry/incidents`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );

  if (res.ok && res.data) {
    return NextResponse.json({ connected: true, incidents: res.data.incidents || [] });
  }

  return NextResponse.json(
    {
      connected: false,
      incidents: [],
      error: res.error || 'Telemetry engine unreachable',
    },
    { status: res.status >= 400 ? res.status : 503 }
  );
}
