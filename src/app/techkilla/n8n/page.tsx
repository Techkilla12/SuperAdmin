'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Workflow,
  ExternalLink,
  RefreshCw,
  Power,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

interface N8nWorkflow {
  id: string;
  name: string;
  active: boolean;
  updatedAt?: string;
}

interface N8nExecution {
  id: string;
  workflowId?: string;
  status?: string;
  finished?: boolean;
  startedAt?: string;
}

interface N8nPayload {
  connected: boolean;
  latencyMs: number;
  apiConfigured: boolean;
  apiOk?: boolean;
  publicUrl: string;
  workflows: N8nWorkflow[];
  executions: N8nExecution[];
  error?: string;
}

export default function N8NPage() {
  const [data, setData] = useState<N8nPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState('');

  const fallbackUrl = process.env.NEXT_PUBLIC_N8N_URL || 'https://n8n.yourdomain.com';

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/n8n/status', { cache: 'no-store' });
      setData((await res.json()) as N8nPayload);
    } catch {
      setData({
        connected: false,
        latencyMs: 0,
        apiConfigured: false,
        publicUrl: fallbackUrl,
        workflows: [],
        executions: [],
        error: 'Failed to reach SuperAdmin BFF',
      });
    } finally {
      setLoading(false);
    }
  }, [fallbackUrl]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  async function toggleWorkflow(wf: N8nWorkflow) {
    setTogglingId(wf.id);
    try {
      const res = await fetch('/api/n8n/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflowId: wf.id, active: !wf.active }),
      });
      if (res.ok) await loadStatus();
    } finally {
      setTogglingId('');
    }
  }

  const activeCount = (data?.workflows || []).filter((w) => w.active).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Workflow className="w-5 h-5 text-rose-400" />
            n8n Automation Engine Hub
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Live workflow state, webhook execution monitor, and direct n8n Studio launch.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={loadStatus}
            className="inline-flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs px-3 py-2 rounded-lg text-gray-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <a
            href={data?.publicUrl || fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-500 text-white font-medium px-4 py-2 rounded-lg text-xs transition"
          >
            Open n8n Web Studio <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {!data?.connected && !loading && (
        <div className="bg-red-950/40 border border-red-800 text-red-300 text-xs px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>n8n engine unreachable ({data?.error || 'offline'}).</span>
        </div>
      )}

      {data?.connected && !data.apiConfigured && (
        <div className="bg-sky-950/40 border border-sky-800 text-sky-300 text-xs px-4 py-3 rounded-lg">
          n8n runtime is online ({data.latencyMs}ms). Set <code className="font-mono">N8N_API_KEY</code> in cluster secrets to list and toggle workflows directly inside SuperAdmin.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">ENGINE HEALTH</div>
          <div className={`text-2xl font-bold mt-1 ${data?.connected ? 'text-emerald-400' : 'text-red-400'}`}>
            {data?.connected ? 'ONLINE' : 'OFFLINE'}
          </div>
          <div className="text-xs text-gray-400 mt-1 font-mono">
            /healthz latency: {data?.latencyMs ?? '--'}ms
          </div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">WORKFLOWS</div>
          <div className="text-2xl font-bold text-white mt-1">
            {data?.apiConfigured ? `${activeCount} / ${data.workflows.length} Active` : '--'}
          </div>
          <div className="text-xs text-rose-400 mt-1 font-mono">Namespace: core-infra</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">RECENT EXECUTIONS</div>
          <div className="text-2xl font-bold text-white mt-1">
            {data?.apiConfigured ? data.executions.length : '--'}
          </div>
          <div className="text-xs text-sky-400 mt-1 font-mono">20 GB PVC + External Postgres</div>
        </div>
      </div>

      {data?.apiConfigured && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-800 text-sm font-bold text-white">
              Workflows
            </div>
            <div className="divide-y divide-gray-800/60">
              {data.workflows.length === 0 ? (
                <div className="p-6 text-center text-xs text-gray-500">No workflows found.</div>
              ) : (
                data.workflows.map((wf) => (
                  <div key={wf.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-white">{wf.name}</div>
                      <div className="text-[11px] font-mono text-gray-500">ID: {wf.id}</div>
                    </div>
                    <button
                      onClick={() => toggleWorkflow(wf)}
                      disabled={togglingId === wf.id}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono border transition ${
                        wf.active
                          ? 'bg-emerald-950/70 border-emerald-800 text-emerald-400'
                          : 'bg-gray-800 border-gray-700 text-gray-400'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      {wf.active ? 'ACTIVE' : 'PAUSED'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-800 text-sm font-bold text-white">
              Recent Executions
            </div>
            <div className="divide-y divide-gray-800/60">
              {data.executions.length === 0 ? (
                <div className="p-6 text-center text-xs text-gray-500">No executions yet.</div>
              ) : (
                data.executions.map((ex) => (
                  <div key={ex.id} className="px-5 py-3 flex items-center justify-between text-xs">
                    <div className="font-mono text-gray-300">
                      #{ex.id} · wf={ex.workflowId || '-'}
                    </div>
                    <div className="flex items-center gap-1.5 font-mono">
                      {ex.status === 'error' ? (
                        <XCircle className="w-3.5 h-3.5 text-red-400" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      <span className={ex.status === 'error' ? 'text-red-400' : 'text-emerald-400'}>
                        {ex.status || (ex.finished ? 'success' : 'running')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
