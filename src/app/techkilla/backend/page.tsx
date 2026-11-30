'use client';

import React from 'react';
import { Server, Activity, Database, ShieldCheck, RefreshCw, Cpu } from 'lucide-react';

export default function TechkillaBackendPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Server className="w-5 h-5 text-emerald-400" />
            Techkilla Core Backend & Services
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Production backend runtime, database connection pool, API latency, and service metrics.
          </p>
        </div>
        <span className="text-xs font-mono px-3 py-1 rounded bg-emerald-950/80 border border-emerald-800 text-emerald-400">
          Service: techkilla-api
        </span>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">API HEALTH</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">100% HEALTHY</div>
          <div className="text-xs text-gray-400 mt-1">HTTP 200 OK (/health)</div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">DATABASE POOL</div>
          <div className="text-2xl font-bold text-white mt-1">PostgreSQL Active</div>
          <div className="text-xs text-sky-400 mt-1">10 Max Connections · SSL</div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">REDIS CACHE</div>
          <div className="text-2xl font-bold text-white mt-1">Redis 7 AOF</div>
          <div className="text-xs text-purple-400 mt-1">Session tokens & Task queues</div>
        </div>

        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">AVG RESPONSE TIME</div>
          <div className="text-2xl font-bold text-white mt-1">24 ms</div>
          <div className="text-xs text-emerald-400 mt-1">FastAPI async runtime</div>
        </div>
      </div>

      {/* Backend Endpoints Overview */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-bold text-white mb-3">Techkilla Backend API Routes</h2>
        <div className="space-y-2 font-mono text-xs">
          <div className="flex items-center justify-between p-3 bg-[#090d16] border border-gray-800 rounded-lg">
            <span className="text-emerald-400 font-bold">GET /api/v1/health</span>
            <span className="text-gray-400">Cluster liveness and readiness probe</span>
            <span className="text-sky-400 font-bold">200 OK</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-[#090d16] border border-gray-800 rounded-lg">
            <span className="text-sky-400 font-bold">POST /api/v1/auth/login</span>
            <span className="text-gray-400">User authentication and JWT token issuance</span>
            <span className="text-gray-300">Protected</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-[#090d16] border border-gray-800 rounded-lg">
            <span className="text-purple-400 font-bold">GET /api/v1/users/me</span>
            <span className="text-gray-400">Authenticated user profile and role verification</span>
            <span className="text-gray-300">Bearer Auth</span>
          </div>
        </div>
      </div>
    </div>
  );
}
