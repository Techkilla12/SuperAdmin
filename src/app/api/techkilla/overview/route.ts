import { NextResponse } from 'next/server';
import { fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';

export async function GET() {
  const { techkillaBackend } = getClusterUrls();
  const apiKey = process.env.TECHKILLA_ADMIN_API_KEY || '';

  const headers: Record<string, string> = {};
  if (apiKey) headers['x-api-key'] = apiKey;

  const [healthRes, statsRes, overviewRes] = await Promise.all([
    fetchUpstreamJson<Record<string, unknown>>(`${techkillaBackend}/api/v1/health`),
    fetchUpstreamJson<{ success: boolean; data?: Record<string, unknown> }>(
      `${techkillaBackend}/api/v1/admin/stats`,
      { headers }
    ),
    fetchUpstreamJson<{ success: boolean; data?: Record<string, unknown> }>(
      `${techkillaBackend}/api/v1/admin/overview`,
      { headers }
    ),
  ]);

  return NextResponse.json({
    connected: healthRes.ok,
    authConfigured: Boolean(apiKey),
    authOk: overviewRes.ok,
    latencyMs: healthRes.latencyMs,
    health: healthRes.data,
    stats: statsRes.data?.data ?? null,
    overview: overviewRes.data?.data ?? null,
    publicLinks: {
      webUrl: process.env.NEXT_PUBLIC_TECHKILLA_WEB_URL || '',
      apiUrl: process.env.NEXT_PUBLIC_TECHKILLA_API_URL || '',
    },
    error: healthRes.error || (overviewRes.ok ? undefined : overviewRes.error),
  });
}
