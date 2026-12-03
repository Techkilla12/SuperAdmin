import { NextRequest, NextResponse } from 'next/server';
import { fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';

const LOOKBACK_MINUTES: Record<string, number> = {
  '15m': 15,
  '1h': 60,
  '6h': 360,
  '24h': 1440,
  '7d': 10080,
};

const VALID_NAMESPACES = new Set([
  'all',
  'shadowfix-prod',
  'techkilla-prod',
  'core-infra',
  'ingress-system',
  'observability',
]);

export async function GET(req: NextRequest) {
  const { loki } = getClusterUrls();
  const params = req.nextUrl.searchParams;
  const ns = params.get('namespace') || 'all';
  const rangeKey = params.get('range') || '1h';
  const search = (params.get('search') || '').trim();
  const limit = Math.min(500, Math.max(10, parseInt(params.get('limit') || '200', 10) || 200));

  const minutes = LOOKBACK_MINUTES[rangeKey] ?? 60;
  const endMs = Date.now();
  const startMs = endMs - minutes * 60 * 1000;

  const safeNs = VALID_NAMESPACES.has(ns) ? ns : 'all';
  const selector = safeNs === 'all' ? '{namespace=~".+"}' : `{namespace="${safeNs}"}`;
  const sanitizedSearch = search.replace(/[`"\\]/g, ' ').trim();
  const logql = sanitizedSearch ? `${selector} |~ "(?i)${sanitizedSearch}"` : selector;

  const qs = new URLSearchParams({
    query: logql,
    start: `${startMs}000000`,
    end: `${endMs}000000`,
    limit: String(limit),
    direction: 'backward',
  });

  const res = await fetchUpstreamJson<{
    status: string;
    data?: {
      result?: Array<{
        stream?: Record<string, string>;
        values?: Array<[string, string]>;
      }>;
    };
  }>(`${loki}/loki/api/v1/query_range?${qs.toString()}`, {}, 4000);

  if (!res.ok || !res.data) {
    return NextResponse.json(
      {
        connected: false,
        logs: [],
        error: res.error || 'Loki unreachable',
      },
      { status: res.status >= 400 ? res.status : 503 }
    );
  }

  const logs: Array<Record<string, unknown>> = [];
  for (const streamItem of res.data.data?.result || []) {
    const labels = streamItem.stream || {};
    for (const [tsNano, rawLine] of streamItem.values || []) {
      const tsMs = tsNano.length > 6 ? Number(tsNano.slice(0, -6)) : Number(tsNano);
      const tsIso = Number.isFinite(tsMs)
        ? new Date(tsMs).toISOString()
        : new Date().toISOString();

      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = JSON.parse(rawLine) as Record<string, unknown>;
      } catch {
        parsed = null;
      }

      logs.push({
        timestamp: (parsed?.timestamp as string) || tsIso,
        namespace: (parsed?.namespace as string) || labels.namespace || '',
        service: (parsed?.service as string) || labels.service || labels.app || 'unknown',
        level: String((parsed?.level as string) || labels.level || 'INFO').toUpperCase(),
        trace_id: (parsed?.trace_id as string) || '',
        step: (parsed?.step as string) || '',
        message: (parsed?.event_message as string) || (parsed?.message as string) || rawLine,
        pod_name: (parsed?.pod_name as string) || '',
      });
    }
  }

  logs.sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
  return NextResponse.json({ connected: true, logs, total: logs.length });
}
