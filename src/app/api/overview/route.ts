import { NextResponse } from 'next/server';
import { fetchPrometheusScalar, fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';
import { ClusterOverviewResponse, ServiceProbeResult } from '@/types';

export async function GET() {
  const urls = getClusterUrls();
  const telemetryToken = process.env.SUPERADMIN_API_TOKEN || '';
  const qdrantKey = process.env.QDRANT_API_KEY || '';
  const litellmKey = process.env.LITELLM_MASTER_KEY || '';

  const publicLinks = {
    techkillaWeb: process.env.NEXT_PUBLIC_TECHKILLA_WEB_URL || 'https://yourdomain.com',
    techkillaApi: process.env.NEXT_PUBLIC_TECHKILLA_API_URL || 'https://api.techkilla.yourdomain.com',
    shadowfix: process.env.NEXT_PUBLIC_SHADOWFIX_URL || 'https://shadowfix.yourdomain.com',
    n8n: process.env.NEXT_PUBLIC_N8N_URL || 'https://n8n.yourdomain.com',
  };

  const [
    telemetryHealth,
    telemetryStats,
    techkillaHealth,
    shadowfixHealth,
    n8nHealth,
    qdrantHealth,
    litellmHealth,
    lokiReady,
    promReady,
    cpuPct,
    memTotalBytes,
    memAvailBytes,
    runningPods,
    unhealthyPods,
  ] = await Promise.all([
    fetchUpstreamJson<{ buffered_logs_count?: number; active_incidents_count?: number }>(
      `${urls.telemetryEngine}/health`
    ),
    fetchUpstreamJson<{
      log_metrics?: {
        buffered_logs?: number;
        errors_last_1000?: number;
        warnings_last_1000?: number;
      };
      active_incidents_count?: number;
    }>(`${urls.telemetryEngine}/api/v1/admin/telemetry/stats`, {
      headers: telemetryToken ? { Authorization: `Bearer ${telemetryToken}` } : {},
    }),
    fetchUpstreamJson<{ status?: string; database?: { type?: string; status?: string } }>(
      `${urls.techkillaBackend}/api/v1/health`
    ),
    fetchUpstreamJson<{ status?: string; redis?: { status?: string }; database?: { status?: string } }>(
      `${urls.shadowfix}/api/health`
    ),
    fetchUpstreamJson<{ status?: string }>(`${urls.n8n}/healthz`),
    fetchUpstreamJson<{ result?: { collections?: Array<{ name: string }> } }>(
      `${urls.qdrant}/collections`,
      { headers: qdrantKey ? { 'api-key': qdrantKey } : {} }
    ),
    fetchUpstreamJson<{ data?: Array<{ id: string }> }>(`${urls.litellm}/v1/models`, {
      headers: litellmKey ? { Authorization: `Bearer ${litellmKey}` } : {},
    }),
    fetchUpstreamJson(`${urls.loki}/ready`),
    fetchUpstreamJson(`${urls.prometheus}/-/ready`),
    fetchPrometheusScalar(
      urls.prometheus,
      '100 - (avg(rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)'
    ),
    fetchPrometheusScalar(urls.prometheus, 'sum(node_memory_MemTotal_bytes)'),
    fetchPrometheusScalar(urls.prometheus, 'sum(node_memory_MemAvailable_bytes)'),
    fetchPrometheusScalar(urls.prometheus, 'count(kube_pod_status_phase{phase="Running"} == 1)'),
    fetchPrometheusScalar(urls.prometheus, 'count(kube_pod_status_phase{phase=~"Failed|Pending|Unknown"} == 1)'),
  ]);

  const toStatus = (ok: boolean, code: number): 'online' | 'degraded' | 'offline' => {
    if (ok) return 'online';
    if (code >= 400) return 'degraded';
    return 'offline';
  };

  const services: ServiceProbeResult[] = [
    {
      id: 'techkilla-api',
      name: 'Techkilla Core Backend',
      namespace: 'techkilla-prod',
      status: toStatus(techkillaHealth.ok, techkillaHealth.status),
      httpStatus: techkillaHealth.status,
      latencyMs: techkillaHealth.latencyMs,
      detail: techkillaHealth.data?.database?.type
        ? `DB: ${techkillaHealth.data.database.type} (${techkillaHealth.data.database.status || 'ok'})`
        : techkillaHealth.error,
      publicUrl: publicLinks.techkillaWeb,
    },
    {
      id: 'shadowfix-api',
      name: 'ShadowFix AI API & UI',
      namespace: 'shadowfix-prod',
      status: toStatus(shadowfixHealth.ok, shadowfixHealth.status),
      httpStatus: shadowfixHealth.status,
      latencyMs: shadowfixHealth.latencyMs,
      detail: shadowfixHealth.ok ? 'Incident & repair desk active' : shadowfixHealth.error,
      publicUrl: publicLinks.shadowfix,
    },
    {
      id: 'n8n',
      name: 'n8n Automation Engine',
      namespace: 'core-infra',
      status: toStatus(n8nHealth.ok, n8nHealth.status),
      httpStatus: n8nHealth.status,
      latencyMs: n8nHealth.latencyMs,
      detail: n8nHealth.ok ? 'Workflow runner ready' : n8nHealth.error,
      publicUrl: publicLinks.n8n,
    },
    {
      id: 'telemetry-engine',
      name: 'Telemetry Stream Hub',
      namespace: 'observability',
      status: toStatus(telemetryHealth.ok, telemetryHealth.status),
      httpStatus: telemetryHealth.status,
      latencyMs: telemetryHealth.latencyMs,
      detail: telemetryHealth.ok
        ? `${telemetryHealth.data?.buffered_logs_count ?? 0} buffered events`
        : telemetryHealth.error,
    },
    {
      id: 'loki',
      name: 'Grafana Loki (7d Logs)',
      namespace: 'observability',
      status: toStatus(lokiReady.ok, lokiReady.status),
      httpStatus: lokiReady.status,
      latencyMs: lokiReady.latencyMs,
      detail: lokiReady.ok ? 'TSDB query engine ready' : lokiReady.error,
    },
    {
      id: 'prometheus',
      name: 'Prometheus Metrics',
      namespace: 'observability',
      status: toStatus(promReady.ok, promReady.status),
      httpStatus: promReady.status,
      latencyMs: promReady.latencyMs,
      detail: promReady.ok ? 'Scraping K3s nodes & pods' : promReady.error,
    },
    {
      id: 'qdrant',
      name: 'Qdrant Vector DB',
      namespace: 'core-infra',
      status: toStatus(qdrantHealth.ok, qdrantHealth.status),
      httpStatus: qdrantHealth.status,
      latencyMs: qdrantHealth.latencyMs,
      detail: qdrantHealth.ok
        ? `${qdrantHealth.data?.result?.collections?.length ?? 0} collections`
        : qdrantHealth.error,
    },
    {
      id: 'litellm',
      name: 'LiteLLM AI Gateway',
      namespace: 'core-infra',
      status: toStatus(litellmHealth.ok, litellmHealth.status),
      httpStatus: litellmHealth.status,
      latencyMs: litellmHealth.latencyMs,
      detail: litellmHealth.ok
        ? `${litellmHealth.data?.data?.length ?? 0} routed models`
        : litellmHealth.error,
    },
  ];

  const totalGb = memTotalBytes ? +(memTotalBytes / 1024 ** 3).toFixed(1) : null;
  const usedGb =
    memTotalBytes && memAvailBytes !== null
      ? +((memTotalBytes - memAvailBytes) / 1024 ** 3).toFixed(1)
      : null;
  const memPct =
    totalGb && usedGb !== null ? Math.round((usedGb / totalGb) * 100) : null;

  const payload: ClusterOverviewResponse = {
    timestamp: new Date().toISOString(),
    services,
    metrics: {
      cpuPercent: cpuPct !== null ? Math.round(cpuPct) : null,
      memoryUsedGb: usedGb,
      memoryTotalGb: totalGb,
      memoryPercent: memPct,
      runningPods: runningPods !== null ? Math.round(runningPods) : null,
      unhealthyPods: unhealthyPods !== null ? Math.round(unhealthyPods) : null,
    },
    telemetryStats: {
      bufferedLogs:
        telemetryStats.data?.log_metrics?.buffered_logs ??
        telemetryHealth.data?.buffered_logs_count ??
        0,
      errorsLast1000: telemetryStats.data?.log_metrics?.errors_last_1000 ?? 0,
      warningsLast1000: telemetryStats.data?.log_metrics?.warnings_last_1000 ?? 0,
      activeIncidents:
        telemetryStats.data?.active_incidents_count ??
        telemetryHealth.data?.active_incidents_count ??
        0,
      streamOnline: telemetryHealth.ok,
    },
    publicLinks,
  };

  return NextResponse.json(payload);
}
