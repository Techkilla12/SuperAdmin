'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Rocket,
  RefreshCw,
  RotateCcw,
  Terminal,
  Server,
  Globe,
  GitBranch,
  AlertTriangle,
  ExternalLink,
  X,
} from 'lucide-react';

interface ClusterSummary {
  id: 'oci' | 'azure';
  name: string;
  configured: boolean;
  connected: boolean;
  nodeCount: number;
  error?: string;
}

interface NodeItem {
  cluster: 'oci' | 'azure';
  name: string;
  ready: boolean;
  arch: string;
  k3sVersion: string;
  os: string;
  allocatableCpu: string;
  allocatableMemory: string;
  usedCpuCores?: number | null;
  allocCpuCores?: number | null;
  cpuPercent?: number | null;
  usedMemoryGb?: number | null;
  allocMemoryGb?: number | null;
  memoryPercent?: number | null;
}

interface WorkloadItem {
  cluster: 'oci' | 'azure';
  name: string;
  namespace: string;
  kind: string;
  desired: number;
  ready: number;
  available: number;
  images: string[];
  message: string;
}

interface PodItem {
  cluster: 'oci' | 'azure';
  name: string;
  namespace: string;
  phase: string;
  ready: string;
  restarts: number;
  reason: string;
  podIP: string;
  nodeName: string;
  images: string[];
  canViewLogs: boolean;
}

interface IngressItem {
  cluster: 'oci' | 'azure';
  name: string;
  namespace: string;
  host: string;
  path: string;
  service: string;
  port: number;
}

interface EventItem {
  cluster: 'oci' | 'azure';
  namespace: string;
  type: string;
  reason: string;
  message: string;
  object: string;
  timestamp: string;
}

interface CicdRun {
  repo: string;
  id: number;
  name: string;
  title: string;
  branch: string;
  sha: string;
  status: string;
  conclusion: string | null;
  url: string;
  updatedAt: string;
}

interface DeploymentsResponse {
  timestamp: string;
  k8sConnected: boolean;
  k8sConfigured: boolean;
  k8sError?: string;
  clusters?: ClusterSummary[];
  nodes: NodeItem[];
  workloads: WorkloadItem[];
  pods: PodItem[];
  ingresses: IngressItem[];
  events: EventItem[];
  cicdRuns: CicdRun[];
}

export default function DeploymentsPage() {
  const [data, setData] = useState<DeploymentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [clusterFilter, setClusterFilter] = useState<'all' | 'oci' | 'azure'>('all');
  const [nsFilter, setNsFilter] = useState('all');
  const [restartingKey, setRestartingKey] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [logModal, setLogModal] = useState<{
    cluster: 'oci' | 'azure';
    namespace: string;
    pod: string;
    logs: string;
    loading: boolean;
    error?: string;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/deployments', { cache: 'no-store' });
      if (res.ok) {
        setData((await res.json()) as DeploymentsResponse);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, 15000);
    return () => clearInterval(timer);
  }, [loadAll]);

  async function restartDeployment(cluster: 'oci' | 'azure', namespace: string, name: string) {
    const key = `${cluster}/${namespace}/${name}`;
    setRestartingKey(key);
    setActionMsg('');
    try {
      const res = await fetch('/api/deployments/restart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cluster, namespace, name }),
      });
      const payload = (await res.json()) as { message?: string; error?: string };
      setActionMsg(payload.message || payload.error || 'Done');
      await loadAll();
    } finally {
      setRestartingKey('');
    }
  }

  async function openPodLogs(cluster: 'oci' | 'azure', namespace: string, pod: string) {
    setLogModal({ cluster, namespace, pod, logs: '', loading: true });
    try {
      const res = await fetch(
        `/api/deployments/pod-logs?cluster=${encodeURIComponent(cluster)}&namespace=${encodeURIComponent(namespace)}&pod=${encodeURIComponent(pod)}&tail=250`,
        { cache: 'no-store' }
      );
      const payload = (await res.json()) as { ok?: boolean; logs?: string; error?: string };
      setLogModal({
        cluster,
        namespace,
        pod,
        logs: payload.logs || '',
        loading: false,
        error: payload.ok ? undefined : payload.error,
      });
    } catch {
      setLogModal({
        cluster,
        namespace,
        pod,
        logs: '',
        loading: false,
        error: 'Failed to reach pod logs endpoint',
      });
    }
  }

  const nodes = (data?.nodes || []).filter(
    (n) => clusterFilter === 'all' || n.cluster === clusterFilter
  );
  const workloads = (data?.workloads || []).filter(
    (w) =>
      (clusterFilter === 'all' || w.cluster === clusterFilter) &&
      (nsFilter === 'all' || w.namespace === nsFilter)
  );
  const pods = (data?.pods || []).filter(
    (p) =>
      (clusterFilter === 'all' || p.cluster === clusterFilter) &&
      (nsFilter === 'all' || p.namespace === nsFilter)
  );
  const ingresses = (data?.ingresses || []).filter(
    (ing) => clusterFilter === 'all' || ing.cluster === clusterFilter
  );
  const events = (data?.events || []).filter(
    (ev) => clusterFilter === 'all' || ev.cluster === clusterFilter
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Rocket className="w-5 h-5 text-amber-400" />
            Deployments, Pods &amp; CI/CD Builds
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Unified OCI + Microsoft Azure K3s workloads, container logs, rollout restarts, Ingress domains, and GitHub Actions.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={clusterFilter}
            onChange={(e) => setClusterFilter(e.target.value as 'all' | 'oci' | 'azure')}
            className="bg-[#090d16] border border-gray-800 text-gray-200 text-xs rounded-lg px-3 py-2 font-mono"
          >
            <option value="all">ALL CLUSTERS</option>
            <option value="oci">OCI PRIMARY</option>
            <option value="azure">AZURE ADD-ONS</option>
          </select>

          <select
            value={nsFilter}
            onChange={(e) => setNsFilter(e.target.value)}
            className="bg-[#090d16] border border-gray-800 text-gray-200 text-xs rounded-lg px-3 py-2 font-mono"
          >
            <option value="all">ALL NAMESPACES</option>
            <option value="techkilla-prod">techkilla-prod</option>
            <option value="shadowfix-prod">shadowfix-prod</option>
            <option value="core-infra">core-infra</option>
            <option value="observability">observability</option>
            <option value="growth-suite">growth-suite</option>
            <option value="ai-services">ai-services</option>
            <option value="qa-runners">qa-runners</option>
            <option value="ingress-system">ingress-system</option>
          </select>

          <button
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs px-3 py-2 rounded-lg text-gray-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {!data?.k8sConnected && !loading && (
        <div className="bg-amber-950/40 border border-amber-800 text-amber-300 text-xs px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Kubernetes API unavailable ({data?.k8sError || 'Not inside cluster'}). CI/CD GitHub Actions builds below still load directly.
          </span>
        </div>
      )}

      {actionMsg && (
        <div className="bg-sky-950/50 border border-sky-800 text-sky-200 text-xs px-4 py-2.5 rounded-lg font-mono">
          {actionMsg}
        </div>
      )}

      {/* Cloud Cluster Federation Status */}
      {data?.clusters && data.clusters.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.clusters.map((c) => (
            <div key={c.id} className="bg-[#111827] border border-gray-800 p-4 rounded-xl flex items-center justify-between">
              <div>
                <div className="text-xs font-mono uppercase text-gray-400">{c.id} CLUSTER</div>
                <div className="text-sm font-bold text-white mt-0.5">{c.name}</div>
                {c.error && !c.connected && (
                  <div className="text-[11px] text-gray-400 mt-1">{c.error}</div>
                )}
              </div>
              <div className="text-right">
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  c.connected
                    ? 'bg-emerald-950 border-emerald-800 text-emerald-400'
                    : c.configured
                    ? 'bg-amber-950 border-amber-800 text-amber-400'
                    : 'bg-gray-900 border-gray-700 text-gray-400'
                }`}>
                  {c.connected ? 'CONNECTED' : c.configured ? 'OFFLINE' : 'UNLINKED'}
                </span>
                <div className="text-[11px] font-mono text-gray-400 mt-1">{c.nodeCount} node(s)</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cluster Nodes */}
      {nodes.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {nodes.map((node) => (
            <div key={`${node.cluster}/${node.name}`} className="bg-[#111827] border border-gray-800 p-4 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Server className="w-5 h-5 text-sky-400" />
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    {node.name}
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-800 text-indigo-300 uppercase">
                      {node.cluster}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-gray-400">
                    {node.arch} · {node.k3sVersion} · {node.os}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  node.ready
                    ? 'bg-emerald-950 border-emerald-800 text-emerald-400'
                    : 'bg-red-950 border-red-800 text-red-400'
                }`}>
                  {node.ready ? 'READY' : 'NOT READY'}
                </span>
                <div className="text-[11px] font-mono text-gray-400 mt-1">
                  {node.cpuPercent !== null && node.cpuPercent !== undefined
                    ? `CPU ${node.cpuPercent}% (${node.usedCpuCores}/${node.allocCpuCores}c)`
                    : `CPU ${node.allocatableCpu}`}
                  {' · '}
                  {node.memoryPercent !== null && node.memoryPercent !== undefined
                    ? `RAM ${node.usedMemoryGb}/${node.allocMemoryGb}GB (${node.memoryPercent}%)`
                    : `Mem ${node.allocatableMemory}`}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Workloads (Deployments & DaemonSets) */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Kubernetes Deployments &amp; DaemonSets ({workloads.length})</h2>
          <span className="text-xs font-mono text-gray-400">Live K3s API</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0c121d] text-gray-400 border-b border-gray-800 font-mono uppercase">
              <tr>
                <th className="px-5 py-3">Workload</th>
                <th className="px-5 py-3">Namespace</th>
                <th className="px-5 py-3">Image</th>
                <th className="px-5 py-3">Replicas</th>
                <th className="px-5 py-3 text-right">Rollout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {workloads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-6 text-center text-gray-500">
                    No workloads loaded.
                  </td>
                </tr>
              ) : (
                workloads.map((w) => {
                  const healthy = w.ready >= w.desired && w.desired > 0;
                  const key = `${w.cluster}/${w.namespace}/${w.name}`;
                  return (
                    <tr key={key} className="hover:bg-gray-800/30">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-white flex items-center gap-2">
                          {w.name}
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded uppercase ${
                            w.cluster === 'azure' ? 'bg-indigo-950 text-indigo-300' : 'bg-sky-950 text-sky-300'
                          }`}>
                            {w.cluster}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-gray-500">{w.kind}</div>
                      </td>
                      <td className="px-5 py-3 font-mono text-sky-400">{w.namespace}</td>
                      <td className="px-5 py-3 font-mono text-gray-300 max-w-xs truncate">
                        {w.images.join(', ')}
                      </td>
                      <td className="px-5 py-3 font-mono">
                        <span className={`px-2 py-0.5 rounded border text-[11px] ${
                          healthy
                            ? 'bg-emerald-950/70 border-emerald-800 text-emerald-400'
                            : 'bg-amber-950/70 border-amber-800 text-amber-400'
                        }`}>
                          {w.ready} / {w.desired}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {w.kind === 'Deployment' ? (
                          <button
                            onClick={() => restartDeployment(w.cluster, w.namespace, w.name)}
                            disabled={restartingKey === key}
                            className="inline-flex items-center gap-1 bg-gray-800 hover:bg-gray-700 border border-gray-700 px-2.5 py-1 rounded text-xs text-gray-200"
                          >
                            <RotateCcw className={`w-3 h-3 ${restartingKey === key ? 'animate-spin' : ''}`} />
                            Restart
                          </button>
                        ) : (
                          <span className="text-gray-600 font-mono">DaemonSet</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Pods & Direct Stdout Viewer */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Running Pods &amp; Container Logs ({pods.length})</h2>
          <span className="text-xs font-mono text-gray-400">Direct Pod Stdout</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0c121d] text-gray-400 border-b border-gray-800 font-mono uppercase">
              <tr>
                <th className="px-5 py-3">Pod</th>
                <th className="px-5 py-3">Namespace</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Ready / Restarts</th>
                <th className="px-5 py-3 text-right">Logs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {pods.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-6 text-center text-gray-500">
                    No pods loaded.
                  </td>
                </tr>
              ) : (
                pods.map((p) => (
                  <tr key={`${p.cluster}/${p.namespace}/${p.name}`} className="hover:bg-gray-800/30">
                    <td className="px-5 py-3 font-mono text-white">
                      <span className="inline-block mr-2 text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-indigo-300 uppercase">
                        {p.cluster}
                      </span>
                      {p.name}
                    </td>
                    <td className="px-5 py-3 font-mono text-gray-400">{p.namespace}</td>
                    <td className="px-5 py-3 font-mono">
                      <span className={p.phase === 'Running' ? 'text-emerald-400' : 'text-amber-400'}>
                        {p.reason || p.phase}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-gray-300">
                      {p.ready} · {p.restarts} restarts
                    </td>
                    <td className="px-5 py-3 text-right">
                      {p.canViewLogs && (
                        <button
                          onClick={() => openPodLogs(p.cluster, p.namespace, p.name)}
                          className="inline-flex items-center gap-1 bg-sky-950/60 hover:bg-sky-900/70 border border-sky-800 px-2.5 py-1 rounded text-xs text-sky-300"
                        >
                          <Terminal className="w-3 h-3" /> Logs
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* GitHub Actions CI/CD + Ingress Routes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-800 flex items-center gap-2 text-sm font-bold text-white">
            <GitBranch className="w-4 h-4 text-emerald-400" />
            GitHub Actions CI/CD Builds
          </div>
          <div className="divide-y divide-gray-800/60 max-h-96 overflow-y-auto">
            {(data?.cicdRuns || []).length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-500">No workflow runs fetched.</div>
            ) : (
              data?.cicdRuns.map((run) => {
                const badge =
                  run.conclusion === 'success'
                    ? 'text-emerald-400 border-emerald-800 bg-emerald-950/60'
                    : run.conclusion === 'failure'
                    ? 'text-red-400 border-red-800 bg-red-950/60'
                    : 'text-amber-400 border-amber-800 bg-amber-950/60';
                return (
                  <div key={run.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{run.repo}</div>
                      <div className="text-gray-400 truncate">
                        {run.name} ({run.branch} · {run.sha})
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`px-2 py-0.5 rounded border font-mono text-[10px] uppercase ${badge}`}>
                        {run.conclusion || run.status}
                      </span>
                      {run.url && (
                        <a
                          href={run.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-400 hover:text-sky-300"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-800 flex items-center gap-2 text-sm font-bold text-white">
            <Globe className="w-4 h-4 text-sky-400" />
            Live Ingress &amp; Cluster Events
          </div>
          <div className="divide-y divide-gray-800/60 max-h-96 overflow-y-auto">
            {ingresses.map((ing, i) => (
              <div key={`${ing.cluster}-${ing.host}-${ing.path}-${i}`} className="px-5 py-2.5 flex items-center justify-between text-xs font-mono">
                <a
                  href={`https://${ing.host}${ing.path}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-400 hover:underline truncate"
                >
                  [{ing.cluster.toUpperCase()}] https://{ing.host}{ing.path}
                </a>
                <span className="text-gray-400">
                  {ing.service}:{ing.port}
                </span>
              </div>
            ))}
            {events.slice(0, 12).map((ev, i) => (
              <div key={`${ev.cluster}-${ev.object}-${i}`} className="px-5 py-2.5 text-xs">
                <div className="flex items-center justify-between font-mono">
                  <span className={ev.type === 'Warning' ? 'text-amber-400' : 'text-gray-400'}>
                    [{ev.cluster.toUpperCase()} · {ev.type}] {ev.reason}
                  </span>
                  <span className="text-gray-500">{ev.namespace}</span>
                </div>
                <div className="text-gray-300 mt-0.5 truncate">{ev.message}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Pod Logs Drawer/Modal */}
      {logModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-[#0b101b] border border-gray-700 rounded-xl overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-gray-800 flex items-center justify-between">
              <div className="font-mono text-xs text-white">
                [{logModal.cluster.toUpperCase()}] Pod Logs: {logModal.namespace} / {logModal.pod}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openPodLogs(logModal.cluster, logModal.namespace, logModal.pod)}
                  className="text-xs px-2.5 py-1 rounded bg-gray-800 text-gray-200 hover:bg-gray-700"
                >
                  Reload
                </button>
                <button
                  onClick={() => setLogModal(null)}
                  className="text-gray-400 hover:text-white p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <pre className="p-4 bg-[#06090e] text-xs font-mono text-gray-200 h-[480px] overflow-auto whitespace-pre-wrap break-words">
              {logModal.loading
                ? 'Fetching container stdout...'
                : logModal.error
                ? `Error: ${logModal.error}`
                : logModal.logs || 'No log lines yet.'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
