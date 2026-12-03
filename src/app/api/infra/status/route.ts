import { NextResponse } from 'next/server';
import { fetchPrometheusScalar, fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';
import { hasClusterConfig, k8sRequest, parseK8sCpuCores, parseK8sMemoryGb } from '@/lib/k8s';

interface RawNode {
  metadata?: { name?: string };
  status?: { allocatable?: { cpu?: string; memory?: string } };
}

interface RawNodeMetric {
  metadata?: { name?: string };
  usage?: { cpu?: string; memory?: string };
}

interface RawPod {
  metadata?: { namespace?: string };
  status?: { phase?: string };
}

async function fetchAzureNodeMetrics() {
  if (!hasClusterConfig('azure')) {
    return { configured: false, online: false };
  }

  const [nodesRes, metricsRes, podsRes] = await Promise.all([
    k8sRequest<{ items?: RawNode[] }>('/api/v1/nodes', { cluster: 'azure', timeoutMs: 2500 }),
    k8sRequest<{ items?: RawNodeMetric[] }>('/apis/metrics.k8s.io/v1beta1/nodes', {
      cluster: 'azure',
      timeoutMs: 2500,
    }),
    k8sRequest<{ items?: RawPod[] }>('/api/v1/pods', { cluster: 'azure', timeoutMs: 2500 }),
  ]);

  if (!nodesRes.ok) {
    return { configured: true, online: false, error: nodesRes.error };
  }

  const metricByNode: Record<string, { cpu?: string; memory?: string }> = {};
  (metricsRes.data?.items || []).forEach((m) => {
    if (m.metadata?.name) metricByNode[m.metadata.name] = m.usage || {};
  });

  let usedCpu = 0;
  let allocCpu = 0;
  let usedMem = 0;
  let allocMem = 0;
  let hasMetrics = false;

  (nodesRes.data?.items || []).forEach((n) => {
    const nm = n.metadata?.name || '';
    const ac = parseK8sCpuCores(n.status?.allocatable?.cpu);
    const am = parseK8sMemoryGb(n.status?.allocatable?.memory);
    if (ac) allocCpu += ac;
    if (am) allocMem += am;
    const m = metricByNode[nm];
    const uc = parseK8sCpuCores(m?.cpu);
    const um = parseK8sMemoryGb(m?.memory);
    if (uc !== null) {
      usedCpu += uc;
      hasMetrics = true;
    }
    if (um !== null) {
      usedMem += um;
      hasMetrics = true;
    }
  });

  const allPods = (podsRes.data?.items || []).filter((p) => p.metadata?.namespace !== 'kube-system');
  const podRunning = allPods.filter((p) => p.status?.phase === 'Running').length;
  const podPendingFailed = allPods.filter(
    (p) => p.status?.phase === 'Pending' || p.status?.phase === 'Failed' || p.status?.phase === 'Unknown'
  ).length;

  return {
    configured: true,
    online: true,
    nodeCount: (nodesRes.data?.items || []).length,
    cpuPercent: hasMetrics && allocCpu > 0 ? Math.min(100, Math.round((usedCpu / allocCpu) * 100)) : null,
    usedCpuCores: hasMetrics ? +usedCpu.toFixed(2) : null,
    allocCpuCores: allocCpu > 0 ? +allocCpu.toFixed(1) : null,
    memUsedGb: hasMetrics ? +usedMem.toFixed(1) : null,
    memTotalGb: allocMem > 0 ? +allocMem.toFixed(1) : null,
    podRunning,
    podPendingFailed,
  };
}

export async function GET() {
  const urls = getClusterUrls();
  const qdrantKey = process.env.QDRANT_API_KEY || '';
  const litellmKey = process.env.LITELLM_MASTER_KEY || '';

  const [
    qdrantRes,
    litellmRes,
    lokiRes,
    promRes,
    cpuPct,
    memTotalBytes,
    memAvailBytes,
    fsSizeBytes,
    fsAvailBytes,
    podRunning,
    podPendingFailed,
    azureMetrics,
  ] = await Promise.all([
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
    fetchPrometheusScalar(
      urls.prometheus,
      'max(node_filesystem_size_bytes{mountpoint=~"/|/host/root",fstype!~"tmpfs|overlay"})'
    ),
    fetchPrometheusScalar(
      urls.prometheus,
      'max(node_filesystem_avail_bytes{mountpoint=~"/|/host/root",fstype!~"tmpfs|overlay"})'
    ),
    fetchPrometheusScalar(urls.prometheus, 'count(kube_pod_status_phase{phase="Running"} == 1)'),
    fetchPrometheusScalar(urls.prometheus, 'count(kube_pod_status_phase{phase=~"Failed|Pending|Unknown"} == 1)'),
    fetchAzureNodeMetrics(),
  ]);

  const memTotalGb = memTotalBytes ? +(memTotalBytes / 1024 ** 3).toFixed(1) : null;
  const memUsedGb =
    memTotalBytes && memAvailBytes !== null
      ? +((memTotalBytes - memAvailBytes) / 1024 ** 3).toFixed(1)
      : null;

  const diskTotalGb = fsSizeBytes ? +(fsSizeBytes / 1024 ** 3).toFixed(1) : null;
  const diskUsedGb =
    fsSizeBytes && fsAvailBytes !== null
      ? +((fsSizeBytes - fsAvailBytes) / 1024 ** 3).toFixed(1)
      : null;

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    qdrant: {
      online: qdrantRes.ok,
      latencyMs: qdrantRes.latencyMs,
      collections: qdrantRes.data?.result?.collections?.map((c) => c.name) ?? [],
      error: qdrantRes.error,
    },
    litellm: {
      online: litellmRes.ok,
      latencyMs: litellmRes.latencyMs,
      models: litellmRes.data?.data?.map((m) => m.id) ?? [],
      error: litellmRes.error,
    },
    loki: {
      online: lokiRes.ok,
      latencyMs: lokiRes.latencyMs,
      error: lokiRes.error,
    },
    prometheus: {
      online: promRes.ok,
      latencyMs: promRes.latencyMs,
      error: promRes.error,
      cpuPercent: cpuPct !== null ? Math.round(cpuPct) : null,
      memUsedGb,
      memTotalGb,
      diskUsedGb,
      diskTotalGb,
      podRunning: podRunning !== null ? Math.round(podRunning) : null,
      podPendingFailed: podPendingFailed !== null ? Math.round(podPendingFailed) : null,
    },
    azureMetrics,
  });
}
