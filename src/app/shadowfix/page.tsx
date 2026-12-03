'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  Terminal,
  ExternalLink,
  RefreshCw,
  Power,
  AlertTriangle,
} from 'lucide-react';
import { ShadowFixIncidentTrace } from '@/types';

interface ShadowFixPayload {
  connected: boolean;
  adminConfigured: boolean;
  latencyMs: number;
  publicUrl: string;
  error?: string;
  health?: {
    status?: string;
    qdrant?: string;
    redis?: { status?: string };
    database?: { status?: string };
  };
  adminOverview?: {
    kill_switch?: boolean;
    visitors?: number;
    pending?: Array<{ id: string; tenant_id: string; status: string }>;
  };
  apiIncidents?: Array<{ id: string; tenant_id?: string; target?: string; status?: string; created_at?: string }>;
  telemetryIncidents?: ShadowFixIncidentTrace[];
}

export default function ShadowFixPage() {
  const [data, setData] = useState<ShadowFixPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingKill, setTogglingKill] = useState(false);

  const fallbackUrl = process.env.NEXT_PUBLIC_SHADOWFIX_URL || 'https://shadowfix.yourdomain.com';

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/shadowfix/status', { cache: 'no-store' });
      setData((await res.json()) as ShadowFixPayload);
    } catch {
      setData({
        connected: false,
        adminConfigured: false,
        latencyMs: 0,
        publicUrl: fallbackUrl,
        error: 'Failed to reach SuperAdmin BFF',
      });
    } finally {
      setLoading(false);
    }
  }, [fallbackUrl]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  async function toggleKillSwitch() {
    if (!data?.adminOverview) return;
    setTogglingKill(true);
    try {
      const res = await fetch('/api/shadowfix/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'kill_switch',
          enabled: !data.adminOverview.kill_switch,
        }),
      });
      if (res.ok) await loadStatus();
    } finally {
      setTogglingKill(false);
    }
  }

  const telemetryTraces = data?.telemetryIncidents || [];
  const apiIncidents = Array.isArray(data?.apiIncidents) ? data.apiIncidents : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-400" />
            ShadowFix AI: Incidents, Health & Telemetry
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Live container logs, Vector trace_id incident rooms, and emergency kill-switch guardrails.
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
          <Link
            href="/telemetry?filter=shadowfix"
            className="inline-flex items-center gap-1.5 bg-red-700 hover:bg-red-600 text-white text-xs px-3 py-2 rounded-lg font-medium"
          >
            <Terminal className="w-3.5 h-3.5" /> Open Live ShadowFix Logs
          </Link>
          <a
            href={data?.publicUrl || fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 text-xs px-3 py-2 rounded-lg"
          >
            Open ShadowFix App <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {!data?.connected && !loading && (
        <div className="bg-amber-950/40 border border-amber-800 text-amber-300 text-xs px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>ShadowFix API unreachable ({data?.error || 'offline'}).</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">SHADOWFIX API</div>
          <div className={`text-2xl font-bold mt-1 ${data?.connected ? 'text-emerald-400' : 'text-red-400'}`}>
            {data?.connected ? 'ONLINE' : 'OFFLINE'}
          </div>
          <div className="text-xs text-gray-400 mt-1 font-mono">
            Latency: {data?.latencyMs ?? '--'}ms
          </div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">TRACE INCIDENTS</div>
          <div className="text-2xl font-bold text-white mt-1">{telemetryTraces.length}</div>
          <div className="text-xs text-purple-400 mt-1 font-mono">From Vector trace_id stream</div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">QDRANT / REDIS</div>
          <div className="text-2xl font-bold text-white mt-1">
            {data?.health?.qdrant || '--'}
          </div>
          <div className="text-xs text-sky-400 mt-1 font-mono">
            Redis: {data?.health?.redis?.status || '--'}
          </div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">GLOBAL KILL SWITCH</div>
          <div className="mt-2 flex items-center justify-between">
            <span
              className={`text-lg font-bold font-mono ${
                data?.adminOverview?.kill_switch ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {data?.adminOverview
                ? data.adminOverview.kill_switch
                  ? 'HALTED'
                  : 'ARMED'
                : 'N/A'}
            </span>
            {data?.adminConfigured && data?.adminOverview && (
              <button
                onClick={toggleKillSwitch}
                disabled={togglingKill}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs text-gray-200"
              >
                <Power className="w-3 h-3" /> Toggle
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-800 text-sm font-bold text-white">
            Live Telemetry Traces (Vector)
          </div>
          <div className="divide-y divide-gray-800/60">
            {telemetryTraces.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-500">
                No trace_id incidents captured yet.
              </div>
            ) : (
              telemetryTraces.map((inc) => (
                <div key={inc.trace_id} className="px-5 py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-mono text-purple-300 font-semibold">{inc.trace_id}</div>
                    <div className="text-gray-400">
                      {inc.repo || 'default'} · step={inc.current_step || '-'}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-gray-800 border border-gray-700 font-mono text-[11px] text-gray-200">
                    {inc.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-800 text-sm font-bold text-white">
            ShadowFix API Incidents
          </div>
          <div className="divide-y divide-gray-800/60">
            {apiIncidents.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-500">
                No ShadowFix incidents recorded.
              </div>
            ) : (
              apiIncidents.map((inc) => (
                <div key={inc.id} className="px-5 py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-mono text-white font-semibold">{inc.id}</div>
                    <div className="text-gray-400">
                      {inc.tenant_id || 'tenant'} · {inc.target || '-'}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-gray-800 border border-gray-700 font-mono text-[11px] text-sky-300">
                    {inc.status || 'unknown'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
