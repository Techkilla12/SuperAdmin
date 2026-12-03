'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Server,
  Cpu,
  Terminal,
  Users,
  Workflow,
  ShieldAlert,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { ClusterOverviewResponse } from '@/types';

export default function OverviewPage() {
  const [data, setData] = useState<ClusterOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/overview', { cache: 'no-store' });
      if (!res.ok) {
        setError(`Overview probe failed (HTTP ${res.status})`);
        return;
      }
      const payload = (await res.json()) as ClusterOverviewResponse;
      setData(payload);
      setError('');
    } catch {
      setError('Unable to reach SuperAdmin server BFF.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
    const timer = setInterval(loadOverview, 10000);
    return () => clearInterval(timer);
  }, [loadOverview]);

  const services = data?.services || [];
  const onlineCount = services.filter((s) => s.status === 'online').length;

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-sky-950/40 via-gray-900 to-indigo-950/40 border border-sky-800/40 p-6 rounded-xl">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Techkilla Unified Operations & Observability
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Single control plane for Techkilla CRM/Backend, ShadowFix incidents & logs, n8n workflows, Loki history, and K3s infrastructure.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={loadOverview}
            className="inline-flex items-center gap-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 px-3 py-2 rounded-lg text-xs font-medium transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/telemetry"
            className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white font-medium px-4 py-2 rounded-lg text-sm transition shadow-lg shadow-sky-900/40"
          >
            <Terminal className="w-4 h-4" />
            Live Logs & Loki
          </Link>
        </div>
      </div>

      {error && (
        <div className="bg-amber-950/40 border border-amber-800 text-amber-300 text-xs px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono">
            <span>SERVICES ONLINE</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">
            {data ? `${onlineCount} / ${services.length}` : '--'}
          </div>
          <div className="text-xs text-gray-400 mt-1 font-mono">
            Live K3s internal DNS health probes
          </div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono">
            <span>ARM64 NODE CPU / RAM</span>
            <Cpu className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">
            {data?.metrics.cpuPercent !== null && data?.metrics.cpuPercent !== undefined
              ? `${data.metrics.cpuPercent}% CPU`
              : 'PromQL Offline'}
          </div>
          <div className="text-xs text-sky-400 mt-1 font-mono">
            {data?.metrics.memoryUsedGb !== null && data?.metrics.memoryTotalGb !== null && data?.metrics.memoryUsedGb !== undefined
              ? `${data.metrics.memoryUsedGb} / ${data.metrics.memoryTotalGb} GB RAM (${data.metrics.memoryPercent ?? '--'}%)`
              : '4 OCPUs · 24 GB RAM (ap-mumbai-1)'}
          </div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono">
            <span>TELEMETRY RING BUFFER</span>
            <Terminal className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-purple-400 mt-2">
            {data ? `${data.telemetryStats.bufferedLogs} events` : '--'}
          </div>
          <div className="text-xs text-gray-400 mt-1 font-mono">
            {data
              ? `${data.telemetryStats.errorsLast1000} errors · ${data.telemetryStats.warningsLast1000} warnings`
              : 'Waiting for Vector stream'}
          </div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono">
            <span>ACTIVE INCIDENTS</span>
            <ShieldAlert className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">
            {data ? data.telemetryStats.activeIncidents : '--'}
          </div>
          <div className="text-xs text-red-400 mt-1 font-mono">
            {data?.telemetryStats.streamOnline ? 'Telemetry Hub Connected' : 'Telemetry Hub Unreachable'}
          </div>
        </div>
      </div>

      {/* Live Cluster Services Matrix */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Live Service Health Matrix</h2>
            <p className="text-xs text-gray-400">
              Direct server-side BFF probes across all Kubernetes namespaces
            </p>
          </div>
          <span className="text-xs font-mono text-gray-400">
            Updated {data?.timestamp ? new Date(data.timestamp).toLocaleTimeString() : '--'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-5">
          {services.map((svc) => {
            const badgeStyle =
              svc.status === 'online'
                ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800'
                : svc.status === 'degraded'
                ? 'bg-amber-950/80 text-amber-400 border-amber-800'
                : 'bg-red-950/80 text-red-400 border-red-800';

            return (
              <div
                key={svc.id}
                className="bg-[#090d16] border border-gray-800 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-gray-400">{svc.namespace}</span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase ${badgeStyle}`}>
                      {svc.status}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-white mt-1.5">{svc.name}</div>
                  <div className="text-xs text-gray-400 mt-1 truncate">
                    {svc.detail || 'No detail'}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-800/80 text-[11px] font-mono">
                  <span className="text-gray-500">{svc.latencyMs}ms</span>
                  {svc.publicUrl ? (
                    <a
                      href={svc.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
                    >
                      Open <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-gray-600">Internal Only</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Control Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-sky-950 border border-sky-800 flex items-center justify-center text-sky-400 mb-3">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-white text-base">CRM, Leads Pipeline &amp; Users</h3>
            <p className="text-xs text-gray-400 mt-1">
              Create &amp; qualify leads, edit notes, inspect AI Scopes, subscribers, and admin users.
            </p>
          </div>
          <Link
            href="/crm"
            className="mt-4 inline-flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 font-medium"
          >
            Open CRM Workspace <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-amber-950 border border-amber-800 flex items-center justify-center text-amber-400 mb-3">
              <Server className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-white text-base">Deployments, Pods &amp; CI/CD</h3>
            <p className="text-xs text-gray-400 mt-1">
              View live K3s deployments, pod stdout logs, restart rollouts, and GitHub Actions build history.
            </p>
          </div>
          <Link
            href="/deployments"
            className="mt-4 inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 font-medium"
          >
            Open Deployments <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-rose-950 border border-rose-800 flex items-center justify-center text-rose-400 mb-3">
              <Workflow className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-white text-base">n8n Workflow Studio</h3>
            <p className="text-xs text-gray-400 mt-1">
              Inspect live workflow executions, activate/pause workflows, or open the full n8n canvas.
            </p>
          </div>
          <Link
            href="/techkilla/n8n"
            className="mt-4 inline-flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300 font-medium"
          >
            Manage n8n <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-red-950 border border-red-800 flex items-center justify-center text-red-400 mb-3">
              <Server className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-white text-base">ShadowFix & Cluster Metrics</h3>
            <p className="text-xs text-gray-400 mt-1">
              Inspect ShadowFix incidents & kill switch, Qdrant collections, LiteLLM models, and Prometheus resource usage.
            </p>
          </div>
          <Link
            href="/shadowfix"
            className="mt-4 inline-flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 font-medium"
          >
            Open ShadowFix Hub <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
