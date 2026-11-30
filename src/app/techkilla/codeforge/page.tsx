'use client';

import React from 'react';
import { Sparkles, Cpu, Clock, Terminal } from 'lucide-react';

export default function CodeForgePage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            CodeForgeAI Engine Operations
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Autonomous multi-file code generation pipelines and refactoring agent monitor.
          </p>
        </div>
        <span className="text-xs font-mono px-3 py-1 rounded bg-amber-950/80 border border-amber-800 text-amber-400">
          Service: codeforge-api
        </span>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">TOTAL GENERATIONS (24H)</div>
          <div className="text-2xl font-bold text-white mt-1">1,840 Tasks</div>
          <div className="text-xs text-amber-400 mt-1">98.4% Success Rate</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">TOKEN ROUTING (LITELLM)</div>
          <div className="text-2xl font-bold text-white mt-1">Gemini 2.5 Flash</div>
          <div className="text-xs text-emerald-400 mt-1">Fallback: Claude 3.5 Sonnet</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">QUEUE DEPTH (REDIS DB 2)</div>
          <div className="text-2xl font-bold text-white mt-1">0 Pending</div>
          <div className="text-xs text-sky-400 mt-1">Worker instances active: 2</div>
        </div>
      </div>

      {/* Active Pipeline Queue */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-800">
          <h2 className="text-sm font-bold text-white">Recent Autonomous Synthesis Jobs</h2>
        </div>
        <div className="p-6 text-xs text-gray-400 font-mono text-center">
          Active synthesis jobs stream directly into the unified Live Telemetry page under the <code className="text-amber-400">[codeforge-api]</code> tag.
        </div>
      </div>
    </div>
  );
}
