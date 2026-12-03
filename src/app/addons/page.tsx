'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Boxes,
  RefreshCw,
  ExternalLink,
  Bot,
  Play,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  Cpu,
} from 'lucide-react';

interface AddonService {
  id: string;
  name: string;
  suite: string;
  namespace: string;
  cluster?: 'oci' | 'azure';
  status: 'online' | 'degraded' | 'offline';
  latencyMs: number;
  internalUrl: string;
  publicUrl: string;
  deployCommand: string;
  error?: string;
}

interface AddonsPayload {
  timestamp: string;
  targetCluster?: 'oci' | 'azure';
  azureConfigured?: boolean;
  k8sConnected: boolean;
  services: AddonService[];
  ollamaModels: Array<{ name: string; sizeMb: number | null }>;
  qaRunners: {
    cronJobs: Array<{ name: string; suspended: boolean; lastScheduleTime: string | null }>;
    recentJobs: Array<{
      cluster?: 'oci' | 'azure';
      name: string;
      state: string;
      createdAt: string | null;
      completionTime: string | null;
    }>;
  };
}

interface AgentQaAuditResult {
  ok?: boolean;
  url?: string;
  httpStatus?: number;
  title?: string;
  h1Count?: number;
  durationMs?: number;
  consoleErrors?: string[];
  pageErrors?: string[];
  error?: string;
}

const STATUS_BADGE: Record<AddonService['status'], string> = {
  online: 'bg-emerald-950/60 text-emerald-400 border-emerald-800/70',
  degraded: 'bg-amber-950/60 text-amber-400 border-amber-800/70',
  offline: 'bg-gray-900 text-gray-400 border-gray-700',
};

export default function AddonsHubPage() {
  const [data, setData] = useState<AddonsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [qaUrl, setQaUrl] = useState('http://techkilla-api.techkilla-prod.svc.cluster.local:8000');
  const [qaRunning, setQaRunning] = useState(false);
  const [qaResult, setQaResult] = useState<AgentQaAuditResult | null>(null);
  const [triggerBusy, setTriggerBusy] = useState<'maestro' | 'evomaster' | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/addons', { cache: 'no-store' });
      if (res.ok) {
        setData((await res.json()) as AddonsPayload);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function runAgentQaAudit(e: React.FormEvent) {
    e.preventDefault();
    setQaRunning(true);
    setQaResult(null);
    try {
      const res = await fetch('/api/addons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'agent_qa_audit', url: qaUrl }),
      });
      const json = (await res.json()) as AgentQaAuditResult;
      setQaResult(json);
    } catch {
      setQaResult({ error: 'Network request to /api/addons failed' });
    } finally {
      setQaRunning(false);
    }
  }

  async function triggerQaJob(tool: 'maestro' | 'evomaster') {
    setTriggerBusy(tool);
    setBanner(null);
    try {
      const res = await fetch('/api/addons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'trigger_qa_job', tool }),
      });
      const json = (await res.json()) as { jobName?: string; error?: string };
      if (res.ok && json.jobName) {
        setBanner(`Triggered QA Job '${json.jobName}' in qa-runners namespace.`);
        await loadData();
      } else {
        setBanner(json.error || `Failed to trigger ${tool} job.`);
      }
    } finally {
      setTriggerBusy(null);
    }
  }

  const onlineCount = (data?.services || []).filter((s) => s.status === 'online').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Boxes className="w-5 h-5 text-indigo-400" />
            AI, Growth &amp; QA Add-on Suites
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Monitor Chatwoot, Postiz, Notifuse, Webmail, Firecrawl, Haystack, Ollama, Agent QA, Maestro &amp; EvoMaster.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`text-xs font-mono px-2.5 py-1.5 rounded-lg border ${
              data?.azureConfigured
                ? 'bg-indigo-950/60 border-indigo-800 text-indigo-300'
                : 'bg-gray-900 border-gray-800 text-gray-400'
            }`}
          >
            {data?.azureConfigured ? 'Cluster: Azure Add-ons' : 'Cluster: OCI Local'}
          </span>
          <span className="text-xs font-mono px-2.5 py-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300">
            {onlineCount} / {(data?.services || []).length} Online
          </span>
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs px-3 py-2 rounded-lg text-gray-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/deployments"
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-3 py-2 rounded-lg font-medium"
          >
            <Terminal className="w-3.5 h-3.5" /> Pods &amp; Logs
          </Link>
        </div>
      </div>

      {banner && (
        <div className="bg-indigo-950/50 border border-indigo-800 text-indigo-200 text-xs px-4 py-3 rounded-xl">
          {banner}
        </div>
      )}

      {/* Services Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {(data?.services || []).map((svc) => (
          <div
            key={svc.id}
            className="bg-[#111827] border border-gray-800 rounded-xl p-4 flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-gray-500 uppercase">
                  {svc.suite} · {(svc.cluster || 'oci').toUpperCase()}
                </span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded border font-medium uppercase ${STATUS_BADGE[svc.status]}`}
                >
                  {svc.status === 'offline' ? 'Not Deployed' : svc.status}
                </span>
              </div>
              <h3 className="text-sm font-bold text-white mt-1.5">{svc.name}</h3>
              <div className="text-[11px] text-gray-400 font-mono mt-1 truncate" title={svc.internalUrl}>
                {svc.internalUrl}
              </div>
              {svc.status !== 'online' && (
                <div className="text-[11px] text-amber-300/80 font-mono mt-1">
                  Deploy: {svc.deployCommand}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gray-800/80 text-xs">
              <span className="text-gray-500 font-mono">
                {svc.status === 'online' ? `${svc.latencyMs}ms` : svc.namespace}
              </span>
              {svc.publicUrl && svc.publicUrl.indexOf('yourdomain.com') === -1 ? (
                <a
                  href={svc.publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-medium"
                >
                  Open UI <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span className="text-gray-600">
                  {svc.publicUrl ? 'Domain pending' : 'Cluster Internal'}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Ollama Local Models & Interactive Agent QA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ollama Models */}
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-400" /> Ollama Local ARM64 Models
            </h2>
            <span className="text-[11px] font-mono text-gray-400">LiteLLM alias: ollama-local</span>
          </div>

          {data?.ollamaModels && data.ollamaModels.length > 0 ? (
            <div className="space-y-2">
              {data.ollamaModels.map((m) => (
                <div
                  key={m.name}
                  className="flex items-center justify-between bg-gray-900/70 border border-gray-800 px-3 py-2 rounded-lg text-xs"
                >
                  <span className="font-mono text-gray-200">{m.name}</span>
                  <span className="font-mono text-gray-400">
                    {m.sizeMb !== null ? `${m.sizeMb} MB` : '--'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-gray-900/60 border border-gray-800 rounded-lg p-3 text-xs text-gray-400 space-y-1">
              <p>No local models pulled yet (or Ollama add-on not deployed).</p>
              <code className="block text-[11px] text-emerald-400 font-mono">
                kubectl exec -n ai-services deploy/ollama -- ollama pull llama3.2:3b
              </code>
            </div>
          )}
        </div>

        {/* Agent QA Browser Runner */}
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Bot className="w-4 h-4 text-sky-400" /> Agent QA Live Playwright Check
          </h2>

          <form onSubmit={runAgentQaAudit} className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              required
              value={qaUrl}
              onChange={(e) => setQaUrl(e.target.value)}
              placeholder="http://techkilla-api.techkilla-prod.svc.cluster.local:8000"
              className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={qaRunning}
              className="inline-flex items-center justify-center gap-1.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg"
            >
              <Play className="w-3.5 h-3.5" />
              {qaRunning ? 'Auditing...' : 'Run Audit'}
            </button>
          </form>

          {qaResult && (
            <div className="bg-gray-900/80 border border-gray-800 rounded-lg p-3 text-xs space-y-1.5">
              {qaResult.error ? (
                <div className="text-red-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {qaResult.error}
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      HTTP {qaResult.httpStatus} · {qaResult.durationMs}ms
                    </span>
                    <span className="font-mono text-gray-400">H1 tags: {qaResult.h1Count}</span>
                  </div>
                  <div className="text-gray-300 truncate">Title: {qaResult.title || '(none)'}</div>
                  {((qaResult.consoleErrors?.length || 0) > 0 || (qaResult.pageErrors?.length || 0) > 0) && (
                    <div className="text-amber-300 font-mono text-[11px]">
                      Console/Page errors: {(qaResult.consoleErrors || []).concat(qaResult.pageErrors || []).join(' | ')}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Maestro & EvoMaster Jobs */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white">On-Demand QA Jobs (Maestro &amp; EvoMaster)</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              CronJobs stay suspended until triggered manually to preserve ARM64 cluster memory.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => triggerQaJob('maestro')}
              disabled={triggerBusy !== null}
              className="inline-flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs px-3 py-2 rounded-lg font-medium"
            >
              <Play className="w-3.5 h-3.5" />
              {triggerBusy === 'maestro' ? 'Starting...' : 'Run Maestro E2E'}
            </button>
            <button
              onClick={() => triggerQaJob('evomaster')}
              disabled={triggerBusy !== null}
              className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs px-3 py-2 rounded-lg font-medium"
            >
              <Play className="w-3.5 h-3.5" />
              {triggerBusy === 'evomaster' ? 'Starting...' : 'Run EvoMaster Fuzz'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-gray-500 border-b border-gray-800 font-mono uppercase">
              <tr>
                <th className="py-2 pr-4">Job Name</th>
                <th className="py-2 pr-4">State</th>
                <th className="py-2 pr-4">Created</th>
                <th className="py-2">Completed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/70">
              {(data?.qaRunners.recentJobs || []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-4 text-gray-500 text-center">
                    No QA jobs triggered yet in qa-runners namespace.
                  </td>
                </tr>
              ) : (
                (data?.qaRunners.recentJobs || []).map((job) => (
                  <tr key={`${job.cluster || 'oci'}/${job.name}`}>
                    <td className="py-2.5 pr-4 font-mono text-gray-200">
                      <span className="inline-block mr-2 text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-indigo-300 uppercase">
                        {job.cluster || 'oci'}
                      </span>
                      {job.name}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-sky-400">{job.state}</td>
                    <td className="py-2.5 pr-4 text-gray-400">{job.createdAt || '--'}</td>
                    <td className="py-2.5 text-gray-400">{job.completionTime || '--'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
