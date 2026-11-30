import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const telemetryUrl = process.env.TELEMETRY_ENGINE_INTERNAL_URL || 'http://superadmin-telemetry-engine.observability.svc.cluster.local:8080';
  const token = process.env.SUPERADMIN_API_TOKEN || '';
  const searchParams = req.nextUrl.searchParams;
  const limit = searchParams.get('limit') || '100';

  try {
    const res = await fetch(`${telemetryUrl}/api/v1/admin/telemetry/recent?limit=${limit}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: 'no-store',
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
  } catch (e) {
    // Return sample events for local dev
  }

  return NextResponse.json({
    logs: [
      {
        timestamp: new Date().toISOString(),
        service: 'shadowfix-worker',
        level: 'INFO',
        trace_id: 'inc_sample_01',
        step: 'e2b_sandbox_verification',
        message: 'ShadowFix worker telemetry link active. Monitoring container stdout.',
      },
      {
        timestamp: new Date().toISOString(),
        service: 'codeatlas-api',
        level: 'INFO',
        message: 'RepoIQ AST semantic parser listening for indexing jobs.',
      },
    ],
    total_buffered: 2,
  });
}
