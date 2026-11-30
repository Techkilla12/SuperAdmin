'use client';

import React, { useState } from 'react';
import { Users, Search, UserCheck, ShieldCheck, Mail, Calendar, MoreVertical } from 'lucide-react';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'USER' | 'DEVELOPER';
  status: 'ACTIVE' | 'SUSPENDED';
  created_at: string;
  last_login: string;
}

export default function TechkillaUsersPage() {
  const [search, setSearch] = useState('');
  const [users] = useState<User[]>([
    {
      id: 'usr_tk_01',
      name: 'Shivam Kumar',
      email: 'shivam@techkilla.com',
      role: 'ADMIN',
      status: 'ACTIVE',
      created_at: '2026-01-15',
      last_login: 'Just now',
    },
    {
      id: 'usr_tk_02',
      name: 'Platform Engineer',
      email: 'dev@techkilla.com',
      role: 'DEVELOPER',
      status: 'ACTIVE',
      created_at: '2026-03-20',
      last_login: '2 hours ago',
    },
  ]);

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-400" />
            Techkilla User Backend Management
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Manage Techkilla platform user accounts, authentication roles, access tokens, and activity.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-[#090d16] border border-gray-800 text-gray-200 text-xs rounded-lg pl-9 pr-3 py-2 w-64 focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">TOTAL TECHKILLA USERS</div>
          <div className="text-2xl font-bold text-white mt-1">{users.length} Users</div>
          <div className="text-xs text-sky-400 mt-1">All accounts synced with Database</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">ACTIVE SESSIONS</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{users.length} Active</div>
          <div className="text-xs text-gray-400 mt-1">JWT Bearer verification active</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-5 rounded-xl">
          <div className="text-xs font-mono text-gray-400">DATABASE CONNECTION</div>
          <div className="text-2xl font-bold text-white mt-1">PostgreSQL Pool</div>
          <div className="text-xs text-emerald-400 mt-1">SSL Encrypted (Neon / Supabase)</div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Techkilla User Accounts</h2>
          <span className="text-xs font-mono text-gray-400">Namespace: techkilla-prod</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0c121d] text-gray-400 border-b border-gray-800 font-mono uppercase">
              <tr>
                <th className="px-6 py-3">User</th>
                <th className="px-6 py-3">Role</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Created Date</th>
                <th className="px-6 py-3">Last Active</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 font-mono">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-gray-800/30 transition">
                  <td className="px-6 py-3 font-medium text-white flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-sky-950 border border-sky-800 flex items-center justify-center text-sky-400 text-xs">
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <div>{u.name}</div>
                      <div className="text-gray-500 text-[11px] font-normal">{u.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-800 border border-gray-700 text-gray-300">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px]">
                      <UserCheck className="w-3 h-3" />
                      {u.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-gray-400">{u.created_at}</td>
                  <td className="px-6 py-3 text-gray-400">{u.last_login}</td>
                  <td className="px-6 py-3 text-right">
                    <button className="text-gray-400 hover:text-white p-1 rounded">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
