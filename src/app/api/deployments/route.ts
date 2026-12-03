import { NextResponse } from 'next/server';
import {
  ClusterId,
  hasClusterConfig,
  isSafeK8sName,
  k8sRequest,
  parseK8sCpuCores,
  parseK8sMemoryGb,
} from '@/lib/k8s';
import { fetchUpstreamJson } from '@/lib/cluster';

interface K8sList<T> {
  items?: T[];
}

interface RawNodeMetric {
  metadata?: { name?: string };
  usage?: { cpu?: string; memory?: string };
}

interface RawNode {
  metadata?: { name?: string; creationTimestamp?: string };
  status?: {
    nodeInfo?: { kubeletVersion?: string; architecture?: string; osImage?: string };
    allocatable?: { cpu?: string; memory?: string };
    conditions?: Array<{ type?: string; status?: string }>;
  };
}

interface RawDeployment {
  metadata?: { name?: string; namespace?: string; creationTimestamp?: string };
  spec?: {
    replicas?: number;
    template?: { spec?: { containers?: Array<{ image?: string }> } };
  };
  status?: {
    readyReplicas?: number;
    availableReplicas?: number;
    updatedReplicas?: number;
    conditions?: Array<{ type?: string; status?: string; message?: string }>;
  };
}

interface RawDaemonSet {
  metadata?: { name?: string; namespace?: string; creationTimestamp?: string };
  spec?: {
    template?: { spec?: { containers?: Array<{ image?: string }> } };
  };
  status?: {
    desiredNumberScheduled?: number;
    numberReady?: number;
    currentNumberScheduled?: number;
  };
}

interface RawPod {
  metadata?: { name?: string; namespace?: string; creationTimestamp?: string };
  spec?: {
    nodeName?: string;
    containers?: Array<{ name?: string; image?: string }>;
  };
  status?: {
    phase?: string;
    podIP?: string;
    containerStatuses?: Array<{
      name?: string;
      ready?: boolean;
      restartCount?: number;
      state?: {
        waiting?: { reason?: string; message?: string };
        terminated?: { reason?: string; exitCode?: number };
      };
    }>;
  };
}

interface RawIngress {
  metadata?: { name?: string; namespace?: string };
  spec?: {
    rules?: Array<{
      host?: string;
      http?: {
        paths?: Array<{
          path?: string;
          backend?: { service?: { name?: string; port?: { number?: number } } };
        }>;
      };
    }>;
  };
}

interface RawEvent {
  metadata?: { namespace?: string; creationTimestamp?: string };
  type?: string;
  reason?: string;
  message?: string;
  lastTimestamp?: string;
  involvedObject?: { kind?: string; name?: string };
}

interface GhRunItem {
  id: number;
  name?: string;
  head_branch?: string;
  head_sha?: string;
  status?: string;
  conclusion?: string | null;
  html_url?: string;
  created_at?: string;
  updated_at?: string;
  display_title?: string;
}

async function fetchClusterSnapshot(cluster: ClusterId) {
  const configured = hasClusterConfig(cluster);
  if (!configured) {
    return {
      cluster,
      configured: false,
      connected: false,
      error: cluster === 'azure' ? 'Azure cluster not configured yet' : 'OCI cluster unconfigured',
      nodes: [],
      workloads: [],
      pods: [],
      ingresses: [],
      events: [],
    };
  }

  const [nodesRes, nodeMetricsRes, deployRes, dsRes, podsRes, ingRes, eventsRes] = await Promise.all([
    k8sRequest<K8sList<RawNode>>('/api/v1/nodes', { cluster }),
    k8sRequest<K8sList<RawNodeMetric>>('/apis/metrics.k8s.io/v1beta1/nodes', { cluster }),
    k8sRequest<K8sList<RawDeployment>>('/apis/apps/v1/deployments', { cluster }),
    k8sRequest<K8sList<RawDaemonSet>>('/apis/apps/v1/daemonsets', { cluster }),
    k8sRequest<K8sList<RawPod>>('/api/v1/pods', { cluster }),
    k8sRequest<K8sList<RawIngress>>('/apis/networking.k8s.io/v1/ingresses', { cluster }),
    k8sRequest<K8sList<RawEvent>>('/api/v1/events?limit=50', { cluster }),
  ]);

  const metricByNode: Record<string, { cpu?: string; memory?: string }> = {};
  (nodeMetricsRes.data?.items || []).forEach((m) => {
    const nm = m.metadata?.name;
    if (nm) metricByNode[nm] = m.usage || {};
  });

  const nodes = (nodesRes.data?.items || []).map((n) => {
    const nodeName = n.metadata?.name || 'node';
    const readyCond = n.status?.conditions?.find((c) => c.type === 'Ready');
    const metric = metricByNode[nodeName];
    const usedCpuCores = parseK8sCpuCores(metric?.cpu);
    const allocCpuCores = parseK8sCpuCores(n.status?.allocatable?.cpu);
    const usedMemoryGb = parseK8sMemoryGb(metric?.memory);
    const allocMemoryGb = parseK8sMemoryGb(n.status?.allocatable?.memory);
    const cpuPercent =
      usedCpuCores !== null && allocCpuCores && allocCpuCores > 0
        ? Math.min(100, Math.round((usedCpuCores / allocCpuCores) * 100))
        : null;
    const memoryPercent =
      usedMemoryGb !== null && allocMemoryGb && allocMemoryGb > 0
        ? Math.min(100, Math.round((usedMemoryGb / allocMemoryGb) * 100))
        : null;

    return {
      cluster,
      name: nodeName,
      ready: readyCond?.status === 'True',
      arch: n.status?.nodeInfo?.architecture || '',
      k3sVersion: n.status?.nodeInfo?.kubeletVersion || '',
      os: n.status?.nodeInfo?.osImage || '',
      allocatableCpu: n.status?.allocatable?.cpu || '',
      allocatableMemory: n.status?.allocatable?.memory || '',
      usedCpuCores,
      allocCpuCores,
      cpuPercent,
      usedMemoryGb,
      allocMemoryGb,
      memoryPercent,
      createdAt: n.metadata?.creationTimestamp || '',
    };
  });

  const deployments = (deployRes.data?.items || [])
    .filter((d) => d.metadata?.namespace !== 'kube-system')
    .map((d) => {
      const cond = d.status?.conditions?.find((c) => c.type === 'Available');
      return {
        cluster,
        name: d.metadata?.name || '',
        namespace: d.metadata?.namespace || '',
        kind: 'Deployment',
        desired: d.spec?.replicas ?? 1,
        ready: d.status?.readyReplicas ?? 0,
        available: d.status?.availableReplicas ?? 0,
        images: (d.spec?.template?.spec?.containers || []).map((c) => c.image || ''),
        message: cond?.message || '',
        createdAt: d.metadata?.creationTimestamp || '',
      };
    });

  const daemonSets = (dsRes.data?.items || [])
    .filter((d) => d.metadata?.namespace !== 'kube-system')
    .map((d) => ({
      cluster,
      name: d.metadata?.name || '',
      namespace: d.metadata?.namespace || '',
      kind: 'DaemonSet',
      desired: d.status?.desiredNumberScheduled ?? 0,
      ready: d.status?.numberReady ?? 0,
      available: d.status?.numberReady ?? 0,
      images: (d.spec?.template?.spec?.containers || []).map((c) => c.image || ''),
      message: '',
      createdAt: d.metadata?.creationTimestamp || '',
    }));

  const pods = (podsRes.data?.items || [])
    .filter((p) => p.metadata?.namespace !== 'kube-system')
    .map((p) => {
      const cStatuses = p.status?.containerStatuses || [];
      const restarts = cStatuses.reduce((sum, cs) => sum + (cs.restartCount || 0), 0);
      const readyCount = cStatuses.filter((cs) => cs.ready).length;
      const issueState = cStatuses.find(
        (cs) => cs.state?.waiting?.reason || cs.state?.terminated?.reason
      );
      const stateReason =
        issueState?.state?.waiting?.reason ||
        issueState?.state?.terminated?.reason ||
        '';
      return {
        cluster,
        name: p.metadata?.name || '',
        namespace: p.metadata?.namespace || '',
        phase: p.status?.phase || 'Unknown',
        ready: `${readyCount}/${Math.max(1, cStatuses.length)}`,
        restarts,
        reason: stateReason,
        podIP: p.status?.podIP || '',
        nodeName: p.spec?.nodeName || '',
        images: (p.spec?.containers || []).map((c) => c.image || ''),
        canViewLogs:
          isSafeK8sName(p.metadata?.name || '') &&
          isSafeK8sName(p.metadata?.namespace || ''),
        createdAt: p.metadata?.creationTimestamp || '',
      };
    });

  const ingresses = (ingRes.data?.items || []).flatMap((ing) =>
    (ing.spec?.rules || []).flatMap((r) =>
      (r.http?.paths || []).map((p) => ({
        cluster,
        name: ing.metadata?.name || '',
        namespace: ing.metadata?.namespace || '',
        host: r.host || '',
        path: p.path || '/',
        service: p.backend?.service?.name || '',
        port: p.backend?.service?.port?.number ?? 80,
      }))
    )
  );

  const events = (eventsRes.data?.items || [])
    .filter((e) => e.metadata?.namespace !== 'kube-system')
    .map((e) => ({
      cluster,
      namespace: e.metadata?.namespace || '',
      type: e.type || 'Normal',
      reason: e.reason || '',
      message: e.message || '',
      object: `${e.involvedObject?.kind || ''}/${e.involvedObject?.name || ''}`,
      timestamp: e.lastTimestamp || e.metadata?.creationTimestamp || '',
    }));

  return {
    cluster,
    configured: true,
    connected: nodesRes.ok,
    error: nodesRes.error,
    nodes,
    workloads: [...deployments, ...daemonSets],
    pods,
    ingresses,
    events,
  };
}

async function fetchCicdRuns() {
  const reposRaw =
    process.env.GITHUB_CICD_REPOS ||
    'shivam9473/Techkilla,shivam9473/shadowfix-ai,Techkilla12/SuperAdmin,Techkilla12/techkilla-infra';
  const repos = reposRaw
    .split(',')
    .map((r) => r.trim())
    .filter(Boolean);
  const token = (process.env.GITHUB_CICD_TOKEN || process.env.GITHUB_TOKEN || '').trim();
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Techkilla-SuperAdmin',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const results = await Promise.all(
    repos.map(async (repo) => {
      const res = await fetchUpstreamJson<{ workflow_runs?: GhRunItem[] }>(
        `https://api.github.com/repos/${repo}/actions/runs?per_page=4`,
        { headers },
        3000
      );
      return (res.data?.workflow_runs || []).map((run) => ({
        repo,
        id: run.id,
        name: run.name || 'Workflow',
        title: run.display_title || run.name || 'Run',
        branch: run.head_branch || 'main',
        sha: (run.head_sha || '').slice(0, 7),
        status: run.status || 'unknown',
        conclusion: run.conclusion || null,
        url: run.html_url || '',
        updatedAt: run.updated_at || run.created_at || '',
      }));
    })
  );

  return results
    .flat()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 16);
}

export async function GET() {
  const [ociSnap, azureSnap, cicdRuns] = await Promise.all([
    fetchClusterSnapshot('oci'),
    fetchClusterSnapshot('azure'),
    fetchCicdRuns(),
  ]);

  const events = [...ociSnap.events, ...azureSnap.events]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 45);

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    k8sConnected: ociSnap.connected || azureSnap.connected,
    k8sConfigured: ociSnap.configured || azureSnap.configured,
    k8sError: ociSnap.error || azureSnap.error,
    clusters: [
      {
        id: 'oci',
        name: 'OCI Primary (Core)',
        configured: ociSnap.configured,
        connected: ociSnap.connected,
        nodeCount: ociSnap.nodes.length,
        error: ociSnap.error,
      },
      {
        id: 'azure',
        name: 'Microsoft Azure (Add-ons)',
        configured: azureSnap.configured,
        connected: azureSnap.connected,
        nodeCount: azureSnap.nodes.length,
        error: azureSnap.error,
      },
    ],
    nodes: [...ociSnap.nodes, ...azureSnap.nodes],
    workloads: [...ociSnap.workloads, ...azureSnap.workloads],
    pods: [...ociSnap.pods, ...azureSnap.pods],
    ingresses: [...ociSnap.ingresses, ...azureSnap.ingresses],
    events,
    cicdRuns,
  });
}
