'use client';

import React from 'react';
import { Cpu, Users, Briefcase, Server } from 'lucide-react';

export default function FoundrlyPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-cyan-400" />
            Foundrly Startup Engine Backend
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Founder workspace orchestration, project state machines, and team engine backend.
          </p>
        </div>
        <span className="text-xs font-mono px-3 py-1 rounded bg-cyan-950/80 border border-cyan-800 text-cyan-400">
          Service: foundrly-api
        </span>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">ACTIVE WORKSPACES</div>
          <div className="text-2xl font-bold text-white mt-1">118 Workspaces</div>
          <div className="text-xs text-cyan-400 mt-1">Multi-tenant isolation</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">CONNECTED FOUNDERS</div>
          <div className="text-2xl font-bold text-white mt-1">340 Users</div>
          <div className="text-xs text-emerald-400 mt-1">Auth0 / Neon DB</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">CONTAINER MEMORY (POD)</div>
          <div className="text-2xl font-bold text-white mt-1">210 MiB / 1024 MiB</div>
          <div className="text-xs text-sky-400 mt-1">Healthy within memory limits</div>
        </div>
      </div>
    </div>
  );
}
