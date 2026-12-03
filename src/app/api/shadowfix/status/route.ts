import { NextRequest, NextResponse } from 'next/server';
import { fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';

export async function GET() {
  const { shadowfix, telemetryEngine } = getClusterUrls();
  const adminKey = process.env.SHADOWFIX_ADMIN_API_KEY || '';
  const telemetryToken = process.env.SUPERADMIN_API_TOKEN || '';
  const publicUrl = process.env.NEXT_PUBLIC_SHADOWFIX_URL || 'https://shadowfix.yourdomain.com';

  const sfHeaders: Record<string, string> = {};
  if (adminKey) sfHeaders['x-admin-key'] = adminKey;

  const [healthRes, overviewRes, metricsRes, incidentsRes, telemetryIncRes] = await Promise.all([
    fetchUpstreamJson<Record<string, unknown>>(`${shadowfix}/api/health`),
    adminKey
      ? fetchUpstreamJson<Record<string, unknown>>(`${shadowfix}/api/admin/overview`, {
          headers: sfHeaders,
        })
      : Promise.resolve({ ok: false, status: 0, latencyMs: 0, data: null }),
    adminKey
      ? fetchUpstreamJson<Record<string, unknown>>(`${shadowfix}/api/superadmin/metrics`, {
          headers: sfHeaders,
        })
      : Promise.resolve({ ok: false, status: 0, latencyMs: 0, data: null }),
    fetchUpstreamJson<{ incidents?: unknown[] }>(`${shadowfix}/api/incidents`),
    fetchUpstreamJson<{ incidents?: unknown[] }>(
      `${telemetryEngine}/api/v1/admin/telemetry/incidents`,
      { headers: telemetryToken ? { Authorization: `Bearer ${telemetryToken}` } : {} }
    ),
  ]);

  return NextResponse.json({
    connected: healthRes.ok,
    adminConfigured: Boolean(adminKey),
    latencyMs: healthRes.latencyMs,
    publicUrl,
    health: healthRes.data,
    adminOverview: overviewRes.data,
    saasMetrics: metricsRes.data,
    apiIncidents: incidentsRes.data?.incidents ?? incidentsRes.data ?? [],
    telemetryIncidents: telemetryIncRes.data?.incidents ?? [],
    error: healthRes.error,
  });
}

export async function POST(req: NextRequest) {
  const { shadowfix } = getClusterUrls();
  const adminKey = process.env.SHADOWFIX_ADMIN_API_KEY || '';
  if (!adminKey) {
    return NextResponse.json(
      { error: 'SHADOWFIX_ADMIN_API_KEY is not configured' },
      { status: 400 }
    );
  }

  const body = (await req.json()) as {
    action?: 'kill_switch';
    enabled?: boolean;
  };

  if (body.action === 'kill_switch') {
    const res = await fetchUpstreamJson(`${shadowfix}/api/admin/kill-switch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': adminKey,
      },
      body: JSON.stringify({ enabled: Boolean(body.enabled) }),
    });
    return NextResponse.json(res.data || { ok: res.ok, error: res.error }, {
      status: res.status || 503,
    });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
