import { NextRequest } from 'next/server';
import { getClusterUrls } from '@/lib/cluster';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { telemetryEngine } = getClusterUrls();
  const token = process.env.SUPERADMIN_API_TOKEN || '';

  try {
    const upstream = await fetch(`${telemetryEngine}/api/v1/admin/telemetry/stream`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        Accept: 'text/event-stream',
      },
      signal: req.signal,
      cache: 'no-store',
    });

    if (!upstream.ok || !upstream.body) {
      return new Response(
        JSON.stringify({ error: `Telemetry stream unavailable (${upstream.status})` }),
        { status: upstream.status || 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Telemetry stream failed',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
