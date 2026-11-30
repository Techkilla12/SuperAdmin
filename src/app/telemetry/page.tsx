'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  Terminal, 
  Search, 
  Play, 
  Pause, 
  Trash2, 
  Filter, 
  ShieldAlert, 
  Cpu, 
  Layers 
} from 'lucide-react';
import { TelemetryLog } from '@/types';

export default function TelemetryPage() {
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get('filter') || 'all';

  const [logs, setLogs] = useState<TelemetryLog[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>(initialFilter);
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Fetch Initial History and connect WebSocket
  useEffect(() => {
    // 1. Initial REST Hydration
    const fetchHistory = async () => {
      try {
        const res = await fetch('/api/telemetry/recent?limit=200');
        if (res.ok) {
          const data = await res.json();
          setLogs(data.logs || []);
        }
      } catch (e) {
        console.error('Failed to load initial telemetry logs', e);
      }
    };
    fetchHistory();

    // 2. Connect to Live WebSocket (BFF Proxy or Direct Telemetry Engine)
    const wsUrl = process.env.NEXT_PUBLIC_TELEMETRY_WS_URL || 'ws://localhost:8080/ws/admin/telemetry/live';
    let ws: WebSocket;

    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => setIsConnected(true);
      ws.onclose = () => setIsConnected(false);
      ws.onerror = () => setIsConnected(false);

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.type === 'INITIAL_HISTORY') {
            setLogs(parsed.data || []);
          } else if (parsed.type === 'LOG_BATCH') {
            setLogs((prev) => [...prev, ...parsed.data].slice(-1000));
          }
        } catch (err) {
          console.error('Failed to parse WebSocket message', err);
        }
      };
    } catch (err) {
      console.error('WebSocket connection failed', err);
    }

    return () => {
      if (ws) ws.close();
    };
  }, []);

  // Auto-scroll to bottom of log stream
  useEffect(() => {
    if (autoScroll && terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  // Filter Logic
  const filteredLogs = logs.filter((log) => {
    // Category Filter
    let matchesCategory = true;
    if (activeCategory === 'shadowfix') {
      matchesCategory = log.service.includes('shadowfix');
    } else if (activeCategory === 'techkilla') {
      matchesCategory = ['codeatlas-api', 'codeforge-api', 'foundrly-api', 'n8n'].includes(log.service);
    } else if (activeCategory === 'infra') {
      matchesCategory = ['redis', 'qdrant', 'litellm', 'ingress-nginx'].includes(log.service);
    }

    // Level Filter
    const matchesLevel = selectedLevel === 'all' || log.level === selectedLevel;

    // Search Query
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      log.message.toLowerCase().includes(q) ||
      (log.trace_id && log.trace_id.toLowerCase().includes(q)) ||
      (log.repo && log.repo.toLowerCase().includes(q));

    return matchesCategory && matchesLevel && matchesSearch;
  });

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-emerald-400" />
            Unified Telemetry & Live Log Streamer
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Real-time stdout/stderr JSON streaming from Kubernetes pods via Vector DaemonSet.
          </p>
        </div>

        {/* Connection Status Indicator */}
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-500 animate-pulse'}`} />
          <span className="text-gray-300">
            {isConnected ? 'WEBSOCKET: CONNECTED' : 'STREAM: DISCONNECTED'}
          </span>
        </div>
      </div>

      {/* Filter Tabs Bar */}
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
            All Logs ({logs.length})
          </button>

          <button
            onClick={() => setActiveCategory('shadowfix')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeCategory === 'shadowfix'
                ? 'bg-red-600 text-white'
                : 'bg-gray-800/60 text-gray-400 hover:text-red-300'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            ShadowFix Logs
          </button>

          <button
            onClick={() => setActiveCategory('techkilla')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeCategory === 'techkilla'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800/60 text-gray-400 hover:text-purple-300'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Techkilla Apps
          </button>

          <button
            onClick={() => setActiveCategory('infra')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeCategory === 'infra'
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-800/60 text-gray-400 hover:text-emerald-300'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            Infrastructure
          </button>
        </div>

        {/* Level and Search Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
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
              placeholder="Search message, trace_id..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#090d16] border border-gray-800 text-gray-200 text-xs rounded-lg pl-8 pr-3 py-1.5 w-48 focus:outline-none focus:border-sky-500"
            />
          </div>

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
            title="Clear Log Screen"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Display Container */}
      <div className="bg-[#06090e] border border-gray-800 rounded-xl p-4 font-mono text-xs leading-relaxed h-[620px] overflow-y-auto shadow-inner">
        {filteredLogs.length === 0 ? (
          <div className="text-gray-500 text-center py-48">
            No telemetry events matching the current category or filter.
          </div>
        ) : (
          filteredLogs.map((log, index) => {
            const isShadowFix = log.service.includes('shadowfix');
            const levelColor =
              log.level === 'ERROR' || log.level === 'CRITICAL'
                ? 'text-red-400 font-bold'
                : log.level === 'WARNING'
                ? 'text-amber-400'
                : 'text-emerald-400';

            return (
              <div key={index} className="py-0.5 border-b border-gray-900/60 hover:bg-gray-900/40 px-1 rounded flex items-start gap-2">
                <span className="text-gray-500 select-none">
                  {log.timestamp ? log.timestamp.slice(11, 19) : '--:--:--'}
                </span>

                <span className={isShadowFix ? 'text-red-400 font-semibold' : 'text-sky-400 font-semibold'}>
                  [{log.service}]
                </span>

                <span className={levelColor}>
                  [{log.level}]
                </span>

                {log.trace_id && (
                  <span className="text-purple-400">
                    trace={log.trace_id}
                  </span>
                )}

                {log.step && (
                  <span className="text-cyan-300">
                    step={log.step}
                  </span>
                )}

                {log.latency_ms ? (
                  <span className="text-gray-500">
                    ({log.latency_ms}ms)
                  </span>
                ) : null}

                <span className="text-gray-200 break-all">
                  {log.message}
                </span>
              </div>
            );
          })
        )}
        <div ref={terminalEndRef} />
      </div>
    </div>
  );
}
