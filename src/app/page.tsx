'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Server, 
  Cpu, 
  Terminal, 
  Layers, 
  Sparkles, 
  Workflow, 
  ShieldAlert, 
  CheckCircle, 
  ExternalLink,
  ArrowRight
} from 'lucide-react';

export default function OverviewPage() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/telemetry/stats');
        if (res.ok) setStats(await res.json());
      } catch (e) {
        // Fallback demo state for preview
        setStats({
          cluster: { status: 'HEALTHY', node_shape: 'VM.Standard.A1.Flex', total_ram_gb: 24, total_ocpu: 4 },
          log_metrics: { buffered_logs: 450, errors_last_1000: 2 },
          active_incidents_count: 1,
        });
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-sky-950/40 via-gray-900 to-indigo-950/40 border border-sky-800/40 p-6 rounded-xl">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Techkilla Platform Operations & Observability
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Centrally managing RepoIQ, CodeForge, Foundrly, n8n automations, and live ShadowFix log telemetry.
          </p>
        </div>
        <Link
          href="/telemetry"
          className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white font-medium px-4 py-2 rounded-lg text-sm transition shadow-lg shadow-sky-900/40"
        >
          <Terminal className="w-4 h-4" />
          Open Live Terminal
        </Link>
      </div>

      {/* Primary KPI Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono">
            <span>OCI COMPUTE SHAPE</span>
            <Server className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-xl font-bold text-white mt-2">Ampere A1 ARM64</div>
          <div className="text-xs text-sky-400 mt-1 font-mono">4 OCPUs · 24 GB RAM (Mumbai)</div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono">
            <span>CLUSTER HEALTH</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-emerald-400 mt-2">100% OPERATIONAL</div>
          <div className="text-xs text-gray-400 mt-1 font-mono">K3s v1.31.2 · 0 Pod Evictions</div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono">
            <span>SHADOWFIX TELEMETRY</span>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-bold text-white mt-2">Remote Stream Live</div>
          <div className="text-xs text-amber-400 mt-1 font-mono">Logs & Incident Traces Only</div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono">
            <span>LOG PIPELINE (VECTOR)</span>
            <Cpu className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-xl font-bold text-purple-400 mt-2">
            {stats?.log_metrics?.buffered_logs || 350}+ buffered
          </div>
          <div className="text-xs text-gray-400 mt-1 font-mono">Real-Time WebSocket Stream</div>
        </div>
      </div>

      {/* Techkilla Platform Microservice Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white">Techkilla Microservices & Engines</h2>
          <span className="text-xs font-mono text-gray-400">Namespace: intelliverse-apps</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* RepoIQ */}
          <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl hover:border-gray-700 transition flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-lg bg-purple-950 border border-purple-800 flex items-center justify-center text-purple-400">
                  <Layers className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800">
                  ONLINE
                </span>
              </div>
              <h3 className="font-bold text-white text-base">RepoIQ (CodeAtlas)</h3>
              <p className="text-xs text-gray-400 mt-1">
                Repository AST parser and semantic vector embedding engine.
              </p>
            </div>
            <Link
              href="/techkilla/repoiq"
              className="mt-4 inline-flex items-center gap-1.5 text-xs text-purple-400 hover:text-purple-300 font-medium"
            >
              Manage Indexing <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* CodeForgeAI */}
          <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl hover:border-gray-700 transition flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-lg bg-amber-950 border border-amber-800 flex items-center justify-center text-amber-400">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800">
                  ONLINE
                </span>
              </div>
              <h3 className="font-bold text-white text-base">CodeForgeAI</h3>
              <p className="text-xs text-gray-400 mt-1">
                Autonomous code generation pipelines and prompt dispatch.
              </p>
            </div>
            <Link
              href="/techkilla/codeforge"
              className="mt-4 inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 font-medium"
            >
              Manage Pipelines <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Foundrly */}
          <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl hover:border-gray-700 transition flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-800 flex items-center justify-center text-cyan-400">
                  <Cpu className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800">
                  ONLINE
                </span>
              </div>
              <h3 className="font-bold text-white text-base">Foundrly Engine</h3>
              <p className="text-xs text-gray-400 mt-1">
                Startup project workspace and team project management engine.
              </p>
            </div>
            <Link
              href="/techkilla/foundrly"
              className="mt-4 inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-medium"
            >
              Manage Workspaces <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* n8n Automation */}
          <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl hover:border-gray-700 transition flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-lg bg-rose-950 border border-rose-800 flex items-center justify-center text-rose-400">
                  <Workflow className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800">
                  ONLINE
                </span>
              </div>
              <h3 className="font-bold text-white text-base">n8n Automation</h3>
              <p className="text-xs text-gray-400 mt-1">
                Self-hosted event bus workflows and webhook triggers.
              </p>
            </div>
            <Link
              href="/techkilla/n8n"
              className="mt-4 inline-flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300 font-medium"
            >
              Open Workflows <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* ShadowFix Remote Status Notice */}
      <div className="bg-[#111827] border border-gray-800 p-6 rounded-xl flex items-start gap-4">
        <div className="p-3 bg-red-950/60 border border-red-800/80 rounded-lg text-red-400">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-bold text-white">
            ShadowFix AI: Telemetry & Logs Integration Mode
          </h3>
          <p className="text-sm text-gray-400 mt-1">
            As configured, ShadowFix user and organization management is handled by ShadowFix's dedicated admin panel. This console receives and monitors all ShadowFix container logs (<code className="text-sky-300 font-mono">shadowfix-api</code> & <code className="text-sky-300 font-mono">shadowfix-worker</code>), E2B sandbox verification events, and GitHub PR remediation traces in real time.
          </p>
          <div className="mt-3">
            <Link
              href="/telemetry?filter=shadowfix"
              className="inline-flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 font-semibold"
            >
              Filter Live ShadowFix Logs <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
