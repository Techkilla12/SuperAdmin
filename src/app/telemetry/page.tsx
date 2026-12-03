'use client';

import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Terminal,
  Search,
  Play,
  Pause,
  Trash2,
  ShieldAlert,
  Cpu,
  Server,
  History,
  Radio,
  AlertTriangle,
} from 'lucide-react';
import { TelemetryLog } from '@/types';

function TelemetryConsoleInner() {
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get('filter') || 'all';

  const [mode, setMode] = useState<'live' | 'loki'>('live');
  const [logs, setLogs] = useState<TelemetryLog[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>(initialFilter);
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lokiRange, setLokiRange] = useState<string>('1h');
  const [lokiNamespace, setLokiNamespace] = useState<string>('all');
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string>('');
  const [loadingLoki, setLoadingLoki] = useState<boolean>(false);

  const terminalEndRef = useRef<HTMLDivElement>(null);

  const queryLokiHistory = useCallback(async () => {
    setLoadingLoki(true);
    setStatusError('');
    try {
      const qs = new URLSearchParams({
        namespace: lokiNamespace,
        range: lokiRange,
        search: searchQuery,
        limit: '300',
      });
      const res = await fetch(`/api/loki/query?${qs.toString()}`, { cache: 'no-store' });
      const data = (await res.json()) as {
        connected?: boolean;
        logs?: TelemetryLog[];
        error?: string;
      };
      if (!res.ok || !data.connected) {
        setStatusError(data.error || 'Loki historical query unavailable.');
        setLogs([]);
        return;
      }
      setLogs(data.logs || []);
    } catch {
      setStatusError('Failed to query Loki via SuperAdmin BFF.');
    } finally {
      setLoadingLoki(false);
    }
  }, [lokiNamespace, lokiRange, searchQuery]);

  // Live SSE Stream via Authenticated Next.js BFF (never exposes SUPERADMIN_API_TOKEN to client)
  useEffect(() => {
    if (mode !== 'live') {
      setIsConnected(false);
      return;
    }

    let cancelled = false;
    let eventSource: EventSource | null = null;

    fetch('/api/telemetry/recent?limit=200', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { connected?: boolean; logs?: TelemetryLog[]; error?: string }) => {
        if (cancelled) return;
        if (data.connected && Array.isArray(data.logs)) {
          setLogs(data.logs);
          setStatusError('');
        } else if (data.error) {
          setStatusError(data.error);
        }
      })
      .catch(() => {
        if (!cancelled) setStatusError('Unable to fetch initial telemetry history.');
      });

    eventSource = new EventSource('/api/telemetry/stream');
    eventSource.onopen = () => {
      if (!cancelled) {
        setIsConnected(true);
        setStatusError('');
      }
    };
    eventSource.onerror = () => {
      if (!cancelled) {
        setIsConnected(false);
      }
    };
    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as {
          type?: string;
          data?: TelemetryLog[];
        };
        if (parsed.type === 'INITIAL_HISTORY') {
          setLogs(parsed.data || []);
        } else if (parsed.type === 'LOG_BATCH' && Array.isArray(parsed.data)) {
          setLogs((prev) => [...prev, ...(parsed.data || [])].slice(-1000));
        }
      } catch {
        // Ignore keepalive / malformed chunk
      }
    };

    return () => {
      cancelled = true;
      if (eventSource) eventSource.close();
    };
  }, [mode]);

  useEffect(() => {
    if (mode === 'loki') {
      queryLokiHistory();
    }
  }, [mode, queryLokiHistory]);

  useEffect(() => {
    if (autoScroll && terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  const filteredLogs = logs.filter((log) => {
    const svc = (log.service || '').toLowerCase();
    const ns = (log.namespace || '').toLowerCase();
    let matchesCategory = true;

    if (activeCategory === 'shadowfix') {
      matchesCategory = svc.includes('shadowfix') || ns === 'shadowfix-prod';
    } else if (activeCategory === 'techkilla') {
      matchesCategory = svc.includes('techkilla') || ns === 'techkilla-prod';
    } else if (activeCategory === 'infra') {
      matchesCategory =
        ns === 'core-infra' ||
        ns === 'ingress-system' ||
        ['redis', 'qdrant', 'litellm', 'n8n', 'ingress-nginx', 'vector'].some((k) =>
          svc.includes(k)
        );
    } else if (activeCategory === 'addons') {
      matchesCategory =
        log.cluster === 'azure' ||
        ns === 'growth-suite' ||
        ns === 'ai-services' ||
        ns === 'qa-runners';
    }

    const matchesLevel =
      selectedLevel === 'all' || (log.level || '').toUpperCase() === selectedLevel;

    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (log.message || '').toLowerCase().includes(q) ||
      (log.trace_id || '').toLowerCase().includes(q) ||
      (log.repo || '').toLowerCase().includes(q) ||
      (log.pod_name || '').toLowerCase().includes(q);

    return matchesCategory && matchesLevel && matchesSearch;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-emerald-400" />
            Telemetry & Historical Log Viewer
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Real-time SSE log stream from Vector/Telemetry Engine + 7-day persistent Loki log queries across every namespace.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Source Toggle */}
          <div className="flex bg-[#111827] border border-gray-800 rounded-lg p-1 text-xs">
            <button
              onClick={() => setMode('live')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition ${
                mode === 'live' ? 'bg-sky-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" /> Live Stream
            </button>
            <button
              onClick={() => setMode('loki')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition ${
                mode === 'loki' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Loki History (7d)
            </button>
          </div>

          {mode === 'live' && (
            <div className="flex items-center gap-2 text-xs font-mono">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isConnected ? 'bg-emerald-500' : 'bg-red-500 animate-pulse'
                }`}
              />
              <span className="text-gray-300">
                {isConnected ? 'STREAM: CONNECTED' : 'STREAM: RECONNECTING'}
              </span>
            </div>
          )}
        </div>
      </div>

      {statusError && (
        <div className="bg-amber-950/40 border border-amber-800 text-amber-300 text-xs px-4 py-2.5 rounded-lg flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{statusError}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111827] border border-gray-800 p-3 rounded-xl">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeCategory === 'all'
                ? 'bg-sky-600 text-white'
                : 'bg-gray-800/60 text-gray-400 hover:text-white'
            }`}
          >
            All ({logs.length})
          </button>

          <button
            onClick={() => setActiveCategory('shadowfix')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeCategory === 'shadowfix'
                ? 'bg-red-600 text-white'
                : 'bg-gray-800/60 text-gray-400 hover:text-red-300'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" /> ShadowFix Logs
          </button>

          <button
            onClick={() => setActiveCategory('techkilla')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeCategory === 'techkilla'
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-800/60 text-gray-400 hover:text-emerald-300'
            }`}
          >
            <Server className="w-3.5 h-3.5" /> Techkilla API
          </button>

          <button
            onClick={() => setActiveCategory('infra')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeCategory === 'infra'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800/60 text-gray-400 hover:text-purple-300'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" /> n8n & Core Infra
          </button>

          <button
            onClick={() => setActiveCategory('addons')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeCategory === 'addons'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-800/60 text-gray-400 hover:text-indigo-300'
            }`}
          >
            <Server className="w-3.5 h-3.5" /> Azure &amp; Add-ons
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {mode === 'loki' && (
            <>
              <select
                value={lokiNamespace}
                onChange={(e) => setLokiNamespace(e.target.value)}
                className="bg-[#090d16] border border-gray-800 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 font-mono focus:outline-none"
              >
                <option value="all">ALL NAMESPACES</option>
                <option value="shadowfix-prod">shadowfix-prod</option>
                <option value="techkilla-prod">techkilla-prod</option>
                <option value="core-infra">core-infra</option>
                <option value="growth-suite">growth-suite</option>
                <option value="ai-services">ai-services</option>
                <option value="qa-runners">qa-runners</option>
                <option value="ingress-system">ingress-system</option>
                <option value="observability">observability</option>
              </select>
              <select
                value={lokiRange}
                onChange={(e) => setLokiRange(e.target.value)}
                className="bg-[#090d16] border border-gray-800 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 font-mono focus:outline-none"
              >
                <option value="15m">Last 15m</option>
                <option value="1h">Last 1h</option>
                <option value="6h">Last 6h</option>
                <option value="24h">Last 24h</option>
                <option value="7d">Last 7d</option>
              </select>
            </>
          )}

          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="bg-[#090d16] border border-gray-800 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 font-mono focus:outline-none"
          >
            <option value="all">ALL LEVELS</option>
            <option value="INFO">INFO</option>
            <option value="WARNING">WARNING</option>
            <option value="ERROR">ERROR</option>
            <option value="CRITICAL">CRITICAL</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search message, pod, trace_id..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#090d16] border border-gray-800 text-gray-200 text-xs rounded-lg pl-8 pr-3 py-1.5 w-52 focus:outline-none focus:border-sky-500"
            />
          </div>

          {mode === 'loki' && (
            <button
              onClick={queryLokiHistory}
              disabled={loadingLoki}
              className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium"
            >
              {loadingLoki ? 'Querying...' : 'Run Query'}
            </button>
          )}

          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 ${
              autoScroll
                ? 'bg-sky-950/60 border-sky-800 text-sky-400'
                : 'bg-gray-800 border-gray-700 text-gray-400'
            }`}
            title="Toggle Auto-Scroll"
          >
            {autoScroll ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => setLogs([])}
            className="p-1.5 rounded-lg bg-gray-800 border border-gray-700 text-gray-400 hover:text-red-400 transition"
            title="Clear Screen"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Output */}
      <div className="bg-[#06090e] border border-gray-800 rounded-xl p-4 font-mono text-xs leading-relaxed h-[620px] overflow-y-auto shadow-inner">
        {filteredLogs.length === 0 ? (
          <div className="text-gray-500 text-center py-48">
            {loadingLoki
              ? 'Querying Grafana Loki TSDB...'
              : 'No logs matching the current filter. When K3s pods emit logs via Vector, they appear here in real time.'}
          </div>
        ) : (
          filteredLogs.map((log, index) => {
            const isShadowFix = (log.service || '').includes('shadowfix');
            const levelColor =
              log.level === 'ERROR' || log.level === 'CRITICAL'
                ? 'text-red-400 font-bold'
                : log.level === 'WARNING'
                ? 'text-amber-400'
                : 'text-emerald-400';

            return (
              <div
                key={`${log.timestamp}-${index}`}
                className="py-1 border-b border-gray-900/60 hover:bg-gray-900/40 px-1 rounded flex flex-wrap items-baseline gap-2"
              >
                <span className="text-gray-500 select-none">
                  {log.timestamp ? log.timestamp.slice(11, 19) : '--:--:--'}
                </span>
                {log.cluster && (
                  <span className={log.cluster === 'azure' ? 'text-indigo-400' : 'text-sky-600'}>
                    [{log.cluster}]
                  </span>
                )}
                {log.namespace && (
                  <span className="text-gray-500">[{log.namespace}]</span>
                )}
                <span className={isShadowFix ? 'text-red-400 font-semibold' : 'text-sky-400 font-semibold'}>
                  [{log.service}]
                </span>
                <span className={levelColor}>[{log.level}]</span>
                {log.trace_id && <span className="text-purple-400">trace={log.trace_id}</span>}
                {log.step && <span className="text-cyan-300">step={log.step}</span>}
                {log.latency_ms ? <span className="text-gray-500">({log.latency_ms}ms)</span> : null}
                <span className="text-gray-200 break-all">{log.message}</span>
              </div>
            );
          })
        )}
        <div ref={terminalEndRef} />
      </div>
    </div>
  );
}

export default function TelemetryPage() {
  return (
    <Suspense fallback={<div className="text-gray-400 text-xs font-mono">Loading Telemetry Console...</div>}>
      <TelemetryConsoleInner />
    </Suspense>
  );
}
