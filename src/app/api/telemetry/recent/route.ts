import { NextRequest, NextResponse } from 'next/server';
import { fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';

export async function GET(req: NextRequest) {
  const { telemetryEngine } = getClusterUrls();
  const token = process.env.SUPERADMIN_API_TOKEN || '';
  const params = req.nextUrl.searchParams;
  const limit = params.get('limit') || '200';
  const service = params.get('service') || '';
  const level = params.get('level') || '';
  const search = params.get('search') || '';

  const qs = new URLSearchParams({ limit });
  if (service && service !== 'all') qs.set('service', service);
  if (level && level !== 'all') qs.set('level', level);
  if (search) qs.set('search', search);

  const res = await fetchUpstreamJson<{ logs: unknown[]; total_buffered: number }>(
    `${telemetryEngine}/api/v1/admin/telemetry/recent?${qs.toString()}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );

  if (res.ok && res.data) {
    return NextResponse.json({
      connected: true,
      ...res.data,
    });
  }

  return NextResponse.json(
    {
      connected: false,
      logs: [],
      total_buffered: 0,
      error: res.error || 'Telemetry engine unreachable',
    },
    { status: res.status >= 400 ? res.status : 503 }
  );
}
