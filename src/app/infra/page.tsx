'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Cpu, Database, Sparkles, Activity, RefreshCw, Terminal } from 'lucide-react';

interface InfraPayload {
  timestamp: string;
  qdrant: { online: boolean; latencyMs: number; collections: string[]; error?: string };
  litellm: { online: boolean; latencyMs: number; models: string[]; error?: string };
  loki: { online: boolean; latencyMs: number; error?: string };
  prometheus: {
    online: boolean;
    latencyMs: number;
    error?: string;
    cpuPercent: number | null;
    memUsedGb: number | null;
    memTotalGb: number | null;
    diskUsedGb: number | null;
    diskTotalGb: number | null;
    podRunning: number | null;
    podPendingFailed: number | null;
  };
  azureMetrics?: {
    configured: boolean;
    online: boolean;
    nodeCount?: number;
    cpuPercent?: number | null;
    usedCpuCores?: number | null;
    allocCpuCores?: number | null;
    memUsedGb?: number | null;
    memTotalGb?: number | null;
    podRunning?: number;
    podPendingFailed?: number;
    error?: string;
  };
}

export default function InfraHubPage() {
  const [data, setData] = useState<InfraPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadInfra = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/infra/status', { cache: 'no-store' });
      if (res.ok) setData((await res.json()) as InfraPayload);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInfra();
  }, [loadInfra]);

  const prom = data?.prometheus;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-purple-400" />
            Cluster Infrastructure & Observability Hub
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Cluster-internal Qdrant collections, LiteLLM routed models, Loki retention, and Prometheus host metrics.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={loadInfra}
            className="inline-flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs px-3 py-2 rounded-lg text-gray-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/telemetry"
            className="inline-flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs px-3 py-2 rounded-lg font-medium"
          >
            <Terminal className="w-3.5 h-3.5" /> Query Loki Logs
          </Link>
        </div>
      </div>

      {/* Node Resource Telemetry */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">CPU UTILIZATION</div>
          <div className="text-2xl font-bold text-white mt-1">
            {prom?.cpuPercent !== null && prom?.cpuPercent !== undefined ? `${prom.cpuPercent}%` : '--'}
          </div>
          <div className="text-xs text-gray-400 mt-1 font-mono">Ampere A1 4 OCPUs</div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">MEMORY USAGE</div>
          <div className="text-2xl font-bold text-white mt-1">
            {prom?.memUsedGb !== null && prom?.memTotalGb !== null && prom?.memUsedGb !== undefined
              ? `${prom.memUsedGb} / ${prom.memTotalGb} GB`
              : '--'}
          </div>
          <div className="text-xs text-sky-400 mt-1 font-mono">Prometheus node metric</div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">BOOT VOLUME DISK</div>
          <div className="text-2xl font-bold text-white mt-1">
            {prom?.diskUsedGb !== null && prom?.diskTotalGb !== null && prom?.diskUsedGb !== undefined
              ? `${prom.diskUsedGb} / ${prom.diskTotalGb} GB`
              : '--'}
          </div>
          <div className="text-xs text-gray-400 mt-1 font-mono">NVMe Root Partition</div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">K3S POD PHASES</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">
            {prom?.podRunning !== null && prom?.podRunning !== undefined ? `${prom.podRunning} Running` : '--'}
          </div>
          <div className="text-xs text-amber-400 mt-1 font-mono">
            Pending/Failed: {prom?.podPendingFailed ?? '--'}
          </div>
        </div>
      </div>

      {/* Microsoft Azure Secondary K3s Telemetry */}
      {data?.azureMetrics?.configured && (
        <div className="bg-[#111827] border border-indigo-900/60 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">
              Microsoft Azure Add-ons Cluster Telemetry (K3s Metrics API)
            </h2>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                data.azureMetrics.online
                  ? 'bg-emerald-950 border-emerald-800 text-emerald-400'
                  : 'bg-red-950 border-red-800 text-red-400'
              }`}
            >
              {data.azureMetrics.online ? `${data.azureMetrics.nodeCount || 1} NODE ONLINE` : 'OFFLINE'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
            <div className="bg-[#090d16] border border-gray-800 p-3.5 rounded-lg">
              <div className="text-gray-400">AZURE CPU USAGE</div>
              <div className="text-lg font-bold text-white mt-1">
                {data.azureMetrics.cpuPercent !== null && data.azureMetrics.cpuPercent !== undefined
                  ? `${data.azureMetrics.cpuPercent}% (${data.azureMetrics.usedCpuCores}/${data.azureMetrics.allocCpuCores}c)`
                  : '--'}
              </div>
            </div>
            <div className="bg-[#090d16] border border-gray-800 p-3.5 rounded-lg">
              <div className="text-gray-400">AZURE MEMORY USAGE</div>
              <div className="text-lg font-bold text-white mt-1">
                {data.azureMetrics.memUsedGb !== null && data.azureMetrics.memTotalGb !== null && data.azureMetrics.memUsedGb !== undefined
                  ? `${data.azureMetrics.memUsedGb} / ${data.azureMetrics.memTotalGb} GB`
                  : '--'}
              </div>
            </div>
            <div className="bg-[#090d16] border border-gray-800 p-3.5 rounded-lg">
              <div className="text-gray-400">AZURE POD PHASES</div>
              <div className="text-lg font-bold text-emerald-400 mt-1">
                {data.azureMetrics.podRunning ?? 0} Running ·{' '}
                <span className="text-amber-400">{data.azureMetrics.podPendingFailed ?? 0} Pending/Failed</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Qdrant */}
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-sky-400" /> Qdrant Vector DB
            </h2>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                data?.qdrant.online
                  ? 'bg-emerald-950 border-emerald-800 text-emerald-400'
                  : 'bg-red-950 border-red-800 text-red-400'
              }`}
            >
              {data?.qdrant.online ? `ONLINE (${data.qdrant.latencyMs}ms)` : 'OFFLINE'}
            </span>
          </div>
          <div className="text-xs text-gray-400 font-mono">
            {data?.qdrant.collections.length ? (
              <ul className="space-y-1">
                {data.qdrant.collections.map((c) => (
                  <li key={c} className="bg-[#090d16] border border-gray-800 px-2.5 py-1.5 rounded text-gray-200">
                    {c}
                  </li>
                ))}
              </ul>
            ) : (
              <span>{data?.qdrant.error || 'No collections loaded.'}</span>
            )}
          </div>
        </div>

        {/* LiteLLM */}
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" /> LiteLLM Gateway
            </h2>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                data?.litellm.online
                  ? 'bg-emerald-950 border-emerald-800 text-emerald-400'
                  : 'bg-red-950 border-red-800 text-red-400'
              }`}
            >
              {data?.litellm.online ? `ONLINE (${data.litellm.latencyMs}ms)` : 'OFFLINE'}
            </span>
          </div>
          <div className="text-xs text-gray-400 font-mono">
            {data?.litellm.models.length ? (
              <ul className="space-y-1">
                {data.litellm.models.map((m) => (
                  <li key={m} className="bg-[#090d16] border border-gray-800 px-2.5 py-1.5 rounded text-gray-200">
                    {m}
                  </li>
                ))}
              </ul>
            ) : (
              <span>{data?.litellm.error || 'No models listed.'}</span>
            )}
          </div>
        </div>

        {/* Loki + Prometheus */}
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" /> Loki & Prometheus
            </h2>
          </div>
          <div className="space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between bg-[#090d16] border border-gray-800 px-3 py-2 rounded">
              <span className="text-gray-300">Grafana Loki (:3100)</span>
              <span className={data?.loki.online ? 'text-emerald-400' : 'text-red-400'}>
                {data?.loki.online ? `READY (${data.loki.latencyMs}ms)` : 'OFFLINE'}
              </span>
            </div>
            <div className="flex items-center justify-between bg-[#090d16] border border-gray-800 px-3 py-2 rounded">
              <span className="text-gray-300">Prometheus (:9090)</span>
              <span className={data?.prometheus.online ? 'text-emerald-400' : 'text-red-400'}>
                {data?.prometheus.online ? `READY (${data.prometheus.latencyMs}ms)` : 'OFFLINE'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
