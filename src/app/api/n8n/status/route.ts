import { NextRequest, NextResponse } from 'next/server';
import { fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';

export async function GET() {
  const { n8n } = getClusterUrls();
  const apiKey = process.env.N8N_API_KEY || '';
  const publicUrl = process.env.NEXT_PUBLIC_N8N_URL || 'https://n8n.yourdomain.com';

  const health = await fetchUpstreamJson<{ status?: string }>(`${n8n}/healthz`);

  if (!apiKey) {
    return NextResponse.json({
      connected: health.ok,
      latencyMs: health.latencyMs,
      apiConfigured: false,
      publicUrl,
      workflows: [],
      executions: [],
      error: health.error,
    });
  }

  const headers = { 'X-N8N-API-KEY': apiKey };
  const [wfRes, execRes] = await Promise.all([
    fetchUpstreamJson<{ data?: unknown[] }>(`${n8n}/api/v1/workflows?limit=50`, { headers }),
    fetchUpstreamJson<{ data?: unknown[] }>(`${n8n}/api/v1/executions?limit=25`, { headers }),
  ]);

  return NextResponse.json({
    connected: health.ok,
    latencyMs: health.latencyMs,
    apiConfigured: true,
    apiOk: wfRes.ok,
    publicUrl,
    workflows: wfRes.data?.data ?? [],
    executions: execRes.data?.data ?? [],
    error: health.error || (wfRes.ok ? undefined : wfRes.error),
  });
}

export async function POST(req: NextRequest) {
  const { n8n } = getClusterUrls();
  const apiKey = process.env.N8N_API_KEY || '';
  if (!apiKey) {
    return NextResponse.json(
      { error: 'N8N_API_KEY is not configured in SuperAdmin environment' },
      { status: 400 }
    );
  }

  const body = (await req.json()) as { workflowId?: string; active?: boolean };
  if (!body.workflowId) {
    return NextResponse.json({ error: 'workflowId is required' }, { status: 400 });
  }

  const action = body.active ? 'activate' : 'deactivate';
  const res = await fetchUpstreamJson(
    `${n8n}/api/v1/workflows/${encodeURIComponent(body.workflowId)}/${action}`,
    {
      method: 'POST',
      headers: { 'X-N8N-API-KEY': apiKey },
    }
  );

  return NextResponse.json(res.data || { ok: res.ok, error: res.error }, {
    status: res.status || 503,
  });
}
