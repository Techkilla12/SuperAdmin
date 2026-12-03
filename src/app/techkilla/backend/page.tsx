'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Server, ExternalLink, RefreshCw, Terminal, AlertTriangle } from 'lucide-react';

interface BackendOverview {
  connected: boolean;
  authOk: boolean;
  latencyMs: number;
  error?: string;
  health?: {
    status?: string;
    service?: string;
    version?: string;
    environment?: string;
    uptimeSeconds?: number;
    database?: { status?: string; type?: string; latencyMs?: number };
    system?: {
      nodeVersion?: string;
      platform?: string;
      memoryUsageMb?: { rss?: number; heapUsed?: number; heapTotal?: number };
    };
  };
  stats?: {
    totalInquiries: number;
    newInquiries: number;
    avgLeadScore: number;
    totalConsultations: number;
    totalSubscribers: number;
    totalWorkflowsRun: number;
  };
  publicLinks?: {
    webUrl: string;
    apiUrl: string;
  };
}

export default function TechkillaBackendPage() {
  const [data, setData] = useState<BackendOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const webUrl = data?.publicLinks?.webUrl || '';
  const apiUrl = data?.publicLinks?.apiUrl || '';

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/techkilla/overview', { cache: 'no-store' });
      setData((await res.json()) as BackendOverview);
    } catch {
      setData({ connected: false, authOk: false, latencyMs: 0, error: 'BFF unreachable' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const h = data?.health;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Server className="w-5 h-5 text-emerald-400" />
            Techkilla Core Backend & API
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Live health, PostgreSQL/SQLite pool latency, Node.js runtime telemetry, and API endpoints.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={loadStatus}
            className="inline-flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs px-3 py-2 rounded-lg text-gray-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/telemetry?filter=techkilla"
            className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs px-3 py-2 rounded-lg font-medium"
          >
            <Terminal className="w-3.5 h-3.5" /> Backend Logs
          </Link>
          {webUrl && webUrl.indexOf('yourdomain.com') === -1 ? (
            <a
              href={webUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs px-3 py-2 rounded-lg font-medium"
            >
              Open Live Site <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : null}
        </div>
      </div>

      {!data?.connected && !loading && (
        <div className="bg-red-950/40 border border-red-800 text-red-300 text-xs px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Techkilla backend unreachable: {data?.error || 'Offline'}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">API STATUS</div>
          <div
            className={`text-2xl font-bold mt-1 ${
              data?.connected ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {data?.connected ? h?.status || 'UP' : 'OFFLINE'}
          </div>
          <div className="text-xs text-gray-400 mt-1 font-mono">
            Probe latency: {data?.latencyMs ?? '--'}ms
          </div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">DATABASE ENGINE</div>
          <div className="text-2xl font-bold text-white mt-1">
            {h?.database?.type || '--'}
          </div>
          <div className="text-xs text-sky-400 mt-1 font-mono">
            {h?.database?.status || 'unknown'} · {h?.database?.latencyMs ?? '--'}ms query
          </div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">NODE MEMORY (RSS)</div>
          <div className="text-2xl font-bold text-white mt-1">
            {h?.system?.memoryUsageMb?.rss ? `${h.system.memoryUsageMb.rss} MB` : '--'}
          </div>
          <div className="text-xs text-purple-400 mt-1 font-mono">
            Heap: {h?.system?.memoryUsageMb?.heapUsed ?? '--'} /{' '}
            {h?.system?.memoryUsageMb?.heapTotal ?? '--'} MB
          </div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">PROCESS UPTIME</div>
          <div className="text-2xl font-bold text-white mt-1">
            {h?.uptimeSeconds !== undefined ? `${Math.floor(h.uptimeSeconds / 60)}m` : '--'}
          </div>
          <div className="text-xs text-emerald-400 mt-1 font-mono">
            {h?.system?.nodeVersion || 'Node 22'} ({h?.environment || '--'})
          </div>
        </div>
      </div>

      <div className="bg-[#111827] border border-gray-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-white">Mounted Production API Surface</h2>
          {apiUrl && apiUrl.indexOf('yourdomain.com') === -1 ? (
            <a
              href={`${apiUrl}/api`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-mono text-sky-400 hover:underline inline-flex items-center gap-1"
            >
              {apiUrl}/api <ExternalLink className="w-3 h-3" />
            </a>
          ) : (
            <span className="text-xs font-mono text-gray-500">Domain pending in .env</span>
          )}
        </div>
        <div className="space-y-2 font-mono text-xs">
          {[
            { route: 'GET /api/v1/health', desc: 'Full database & memory health check' },
            { route: 'POST /api/v1/inquiries', desc: 'Public intake + lead scoring' },
            { route: 'POST /api/v1/consultation/scope', desc: 'SKILA AI project roadmap generator' },
            { route: 'POST /api/v1/automation/simulate', desc: 'Document triage & auto-responder lab' },
            { route: 'GET /api/v1/admin/overview', desc: 'Aggregated admin telemetry & CRM snapshot' },
            { route: 'GET /api/v1/admin/stats', desc: 'Lead score, problem & funnel metrics' },
          ].map((r) => (
            <div
              key={r.route}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-[#090d16] border border-gray-800 rounded-lg"
            >
              <span className="text-emerald-400 font-bold">{r.route}</span>
              <span className="text-gray-400">{r.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
