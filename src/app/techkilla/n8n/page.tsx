'use client';

import React from 'react';
import { Workflow, ExternalLink, Activity, Database, CheckCircle } from 'lucide-react';

export default function N8NPage() {
  const n8nUrl = process.env.NEXT_PUBLIC_N8N_URL || 'https://n8n.yourdomain.com';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Workflow className="w-5 h-5 text-rose-400" />
            n8n Automation Engine Hub
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Enterprise workflow automation, webhook routing, and integration pipeline control.
          </p>
        </div>
        <a
          href={n8nUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-500 text-white font-medium px-4 py-2 rounded-lg text-xs transition"
        >
          Open n8n Web Studio <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">ACTIVE WORKFLOWS</div>
          <div className="text-2xl font-bold text-white mt-1">24 Workflows</div>
          <div className="text-xs text-rose-400 mt-1">ShadowFix PR alerts, Email triggers</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">EXECUTION HISTORY PRUNING</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">Enabled (168h Max)</div>
          <div className="text-xs text-gray-400 mt-1">Prevents database bloat</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">STORAGE PERSISTENCE</div>
          <div className="text-2xl font-bold text-white mt-1">20 GB PVC</div>
          <div className="text-xs text-sky-400 mt-1">Oracle NVMe Block Volume</div>
        </div>
      </div>
    </div>
  );
}
