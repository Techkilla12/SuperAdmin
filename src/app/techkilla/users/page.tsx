'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Mail,
  Sparkles,
  Workflow,
  Plus,
  Save,
  X,
} from 'lucide-react';

interface InquiryRow {
  id: string;
  name: string;
  email: string;
  company?: string;
  stage?: string;
  problem?: string;
  details?: string;
  notes?: string;
  status: string;
  lead_score: number;
  created_at: string;
}

interface AdminUserRow {
  id: string;
  email: string;
  role: string;
  created_at: string;
}

interface ConsultationRow {
  id: string;
  client_name: string;
  email: string;
  company_name?: string;
  domain?: string;
  pain_points?: string;
  budget?: string;
  created_at: string;
}

interface SubscriberRow {
  id: string;
  email: string;
  is_active: number;
  created_at: string;
}

interface TechkillaOverviewData {
  connected: boolean;
  authConfigured: boolean;
  authOk: boolean;
  error?: string;
  overview?: {
    counts: {
      inquiries: number;
      newInquiries: number;
      consultations: number;
      subscribers: number;
      workflows: number;
      adminUsers: number;
    };
    inquiries: InquiryRow[];
    consultations: ConsultationRow[];
    subscribers: SubscriberRow[];
    adminUsers: AdminUserRow[];
  };
}

export default function CrmWorkspacePage() {
  const [data, setData] = useState<TechkillaOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tab, setTab] = useState<'inquiries' | 'consultations' | 'subscribers' | 'admins'>('inquiries');
  const [updatingId, setUpdatingId] = useState<string>('');
  const [editingLead, setEditingLead] = useState<{ id: string; notes: string; status: string } | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newLead, setNewLead] = useState({
    name: '',
    email: '',
    company: '',
    stage: 'Ready to build',
    problem: 'Too much manual work',
    details: '',
  });
  const [savingNew, setSavingNew] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/techkilla/overview', { cache: 'no-store' });
      const payload = (await res.json()) as TechkillaOverviewData;
      setData(payload);
    } catch {
      setData({
        connected: false,
        authConfigured: false,
        authOk: false,
        error: 'Failed to reach SuperAdmin BFF',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function updateLead(id: string, patch: { status?: string; notes?: string }) {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/techkilla/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        setEditingLead(null);
        await loadData();
      }
    } finally {
      setUpdatingId('');
    }
  }

  async function createLead(e: React.FormEvent) {
    e.preventDefault();
    setSavingNew(true);
    try {
      const res = await fetch('/api/techkilla/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLead),
      });
      if (res.ok) {
        setShowAddModal(false);
        setNewLead({
          name: '',
          email: '',
          company: '',
          stage: 'Ready to build',
          problem: 'Too much manual work',
          details: '',
        });
        await loadData();
      }
    } finally {
      setSavingNew(false);
    }
  }

  async function deleteInquiry(id: string) {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/techkilla/inquiries/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) await loadData();
    } finally {
      setUpdatingId('');
    }
  }

  const counts = data?.overview?.counts;
  const q = search.trim().toLowerCase();
  const inquiries = (data?.overview?.inquiries || []).filter((item) => {
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      (item.company || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const consultations = (data?.overview?.consultations || []).filter(
    (item) =>
      !q ||
      item.client_name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q)
  );
  const subscribers = (data?.overview?.subscribers || []).filter(
    (item) => !q || item.email.toLowerCase().includes(q)
  );
  const adminUsers = data?.overview?.adminUsers || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-400" />
            SuperAdmin CRM, Leads Pipeline &amp; Users
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Add leads, update deal stages/notes, and review AI Scoper submissions synced with PostgreSQL.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search name, email, company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-[#090d16] border border-gray-800 text-gray-200 text-xs rounded-lg pl-9 pr-3 py-2 w-56 focus:outline-none focus:border-sky-500"
            />
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs px-3 py-2 rounded-lg font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Add Lead
          </button>
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs px-3 py-2 rounded-lg text-gray-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {(!data?.connected || !data?.authOk) && !loading && (
        <div className="bg-amber-950/40 border border-amber-800 text-amber-300 text-xs px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {!data?.connected
              ? `Techkilla Backend unreachable (${data?.error || 'offline'}).`
              : 'TECHKILLA_ADMIN_API_KEY is missing or rejected.'}
          </span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-gray-800 p-4 rounded-xl">
          <div className="text-xs font-mono text-gray-400">CRM LEADS</div>
          <div className="text-2xl font-bold text-white mt-1">{counts?.inquiries ?? '--'}</div>
          <div className="text-xs text-sky-400 mt-1">{counts?.newInquiries ?? 0} new awaiting outreach</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-4 rounded-xl">
          <div className="text-xs font-mono text-gray-400">AI CONSULTATIONS</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{counts?.consultations ?? '--'}</div>
          <div className="text-xs text-gray-400 mt-1">SKILA roadmap scopes</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-4 rounded-xl">
          <div className="text-xs font-mono text-gray-400">SUBSCRIBERS</div>
          <div className="text-2xl font-bold text-purple-400 mt-1">{counts?.subscribers ?? '--'}</div>
          <div className="text-xs text-gray-400 mt-1">Newsletter list</div>
        </div>
        <div className="bg-[#111827] border border-gray-800 p-4 rounded-xl">
          <div className="text-xs font-mono text-gray-400">ADMIN ACCOUNTS</div>
          <div className="text-2xl font-bold text-white mt-1">{counts?.adminUsers ?? '--'}</div>
          <div className="text-xs text-emerald-400 mt-1">Database synchronized</div>
        </div>
      </div>

      {/* Tabs + Stage Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'inquiries', label: `Leads CRM (${inquiries.length})`, icon: Mail },
            { id: 'consultations', label: `AI Scopes (${consultations.length})`, icon: Sparkles },
            { id: 'subscribers', label: `Subscribers (${subscribers.length})`, icon: Workflow },
            { id: 'admins', label: `Admin Users (${adminUsers.length})`, icon: CheckCircle2 },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition ${
                  active
                    ? 'bg-sky-600 border-sky-500 text-white'
                    : 'bg-[#111827] border-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'inquiries' && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#090d16] border border-gray-800 text-gray-200 text-xs rounded-lg px-3 py-2 font-mono"
          >
            <option value="ALL">ALL STAGES</option>
            <option value="NEW">NEW</option>
            <option value="CONTACTED">CONTACTED</option>
            <option value="QUALIFIED">QUALIFIED</option>
            <option value="CLOSED">CLOSED</option>
          </select>
        )}
      </div>

      {/* Tables */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
        {tab === 'inquiries' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0c121d] text-gray-400 border-b border-gray-800 font-mono uppercase">
                <tr>
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">Focus &amp; Notes</th>
                  <th className="px-5 py-3">Score</th>
                  <th className="px-5 py-3">Stage</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {inquiries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-gray-500">
                      No leads found.
                    </td>
                  </tr>
                ) : (
                  inquiries.map((inq) => {
                    const isEditing = editingLead?.id === inq.id;
                    return (
                      <tr key={inq.id} className="hover:bg-gray-800/30 align-top">
                        <td className="px-5 py-3">
                          <div className="font-semibold text-white">{inq.name}</div>
                          <div className="text-gray-400 font-mono text-[11px]">{inq.email}</div>
                          {inq.company && <div className="text-gray-500 text-[11px]">{inq.company}</div>}
                        </td>
                        <td className="px-5 py-3 text-gray-300 max-w-md">
                          <div className="font-medium text-white">{inq.problem || '-'}</div>
                          {inq.details && <div className="text-gray-400 text-[11px] mt-0.5">{inq.details}</div>}
                          {isEditing ? (
                            <div className="mt-2 flex gap-2">
                              <input
                                type="text"
                                value={editingLead.notes}
                                onChange={(e) =>
                                  setEditingLead({ ...editingLead, notes: e.target.value })
                                }
                                className="flex-1 bg-[#090d16] border border-sky-700 rounded px-2 py-1 text-xs text-white"
                                placeholder="CRM follow-up notes..."
                              />
                              <button
                                onClick={() =>
                                  updateLead(inq.id, {
                                    status: editingLead.status,
                                    notes: editingLead.notes,
                                  })
                                }
                                className="inline-flex items-center gap-1 bg-emerald-700 hover:bg-emerald-600 text-white px-2.5 py-1 rounded text-xs"
                              >
                                <Save className="w-3 h-3" /> Save
                              </button>
                            </div>
                          ) : (
                            <div
                              onClick={() =>
                                setEditingLead({
                                  id: inq.id,
                                  notes: inq.notes || '',
                                  status: inq.status,
                                })
                              }
                              className="text-[11px] text-sky-400/90 mt-1 cursor-pointer hover:underline"
                            >
                              Notes: {inq.notes || 'Click to add note...'}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3 font-mono text-sky-400 font-semibold">
                          {inq.lead_score}/100
                        </td>
                        <td className="px-5 py-3">
                          <select
                            value={inq.status}
                            disabled={updatingId === inq.id}
                            onChange={(e) => updateLead(inq.id, { status: e.target.value })}
                            className="bg-[#090d16] border border-gray-700 text-gray-200 rounded px-2 py-1 text-xs font-mono"
                          >
                            <option value="NEW">NEW</option>
                            <option value="CONTACTED">CONTACTED</option>
                            <option value="QUALIFIED">QUALIFIED</option>
                            <option value="CLOSED">CLOSED</option>
                          </select>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            onClick={() => deleteInquiry(inq.id)}
                            disabled={updatingId === inq.id}
                            className="text-gray-400 hover:text-red-400 p-1.5 rounded"
                            title="Delete lead"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'consultations' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0c121d] text-gray-400 border-b border-gray-800 font-mono uppercase">
                <tr>
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">Domain</th>
                  <th className="px-5 py-3">Focus</th>
                  <th className="px-5 py-3">Budget</th>
                  <th className="px-5 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {consultations.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-gray-500">
                      No AI consultation submissions yet.
                    </td>
                  </tr>
                ) : (
                  consultations.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-800/30">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-white">{c.client_name}</div>
                        <div className="text-gray-400 font-mono text-[11px]">{c.email}</div>
                      </td>
                      <td className="px-5 py-3 text-gray-300">{c.domain || '-'}</td>
                      <td className="px-5 py-3 text-gray-300">{c.pain_points || '-'}</td>
                      <td className="px-5 py-3 font-mono text-emerald-400">{c.budget || '-'}</td>
                      <td className="px-5 py-3 font-mono text-gray-400">
                        {new Date(c.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'subscribers' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0c121d] text-gray-400 border-b border-gray-800 font-mono uppercase">
                <tr>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Subscribed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {subscribers.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-gray-500">
                      No newsletter subscribers yet.
                    </td>
                  </tr>
                ) : (
                  subscribers.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-800/30">
                      <td className="px-5 py-3 font-mono text-white">{s.email}</td>
                      <td className="px-5 py-3">
                        <span className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-800 text-emerald-400 text-[11px] font-mono">
                          {s.is_active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-mono text-gray-400">
                        {new Date(s.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'admins' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0c121d] text-gray-400 border-b border-gray-800 font-mono uppercase">
                <tr>
                  <th className="px-5 py-3">ID</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {adminUsers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-gray-500">
                      No admin accounts loaded.
                    </td>
                  </tr>
                ) : (
                  adminUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-800/30">
                      <td className="px-5 py-3 font-mono text-gray-400">{u.id}</td>
                      <td className="px-5 py-3 font-mono text-white">{u.email}</td>
                      <td className="px-5 py-3">
                        <span className="px-2 py-0.5 rounded bg-sky-950 border border-sky-800 text-sky-300 font-mono text-[11px] uppercase">
                          {u.role}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-mono text-gray-400">
                        {new Date(u.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Lead Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0d131f] border border-gray-700 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h2 className="text-sm font-bold text-white">Add New CRM Lead</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={createLead} className="space-y-3 text-xs">
              <input
                required
                placeholder="Full Name"
                value={newLead.name}
                onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                className="w-full bg-[#090d16] border border-gray-800 rounded-lg px-3 py-2 text-white"
              />
              <input
                required
                type="email"
                placeholder="Work Email"
                value={newLead.email}
                onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                className="w-full bg-[#090d16] border border-gray-800 rounded-lg px-3 py-2 text-white"
              />
              <input
                placeholder="Company"
                value={newLead.company}
                onChange={(e) => setNewLead({ ...newLead, company: e.target.value })}
                className="w-full bg-[#090d16] border border-gray-800 rounded-lg px-3 py-2 text-white"
              />
              <select
                value={newLead.stage}
                onChange={(e) => setNewLead({ ...newLead, stage: e.target.value })}
                className="w-full bg-[#090d16] border border-gray-800 rounded-lg px-3 py-2 text-white"
              >
                <option value="Ready to build">Ready to build</option>
                <option value="Improving an existing system">Improving an existing system</option>
                <option value="Exploring an idea">Exploring an idea</option>
              </select>
              <select
                value={newLead.problem}
                onChange={(e) => setNewLead({ ...newLead, problem: e.target.value })}
                className="w-full bg-[#090d16] border border-gray-800 rounded-lg px-3 py-2 text-white"
              >
                <option value="Too much manual work">Too much manual work</option>
                <option value="Systems don't communicate">Systems don&apos;t communicate</option>
                <option value="Need to build a product">Need to build a product</option>
                <option value="Product needs more engagement">Product needs more engagement</option>
                <option value="Data Analytics, Snowflake & Excel BI">Data Analytics, Snowflake &amp; Excel BI</option>
                <option value="IT Support & 24/7 Call Operations">IT Support &amp; 24/7 Call Operations</option>
              </select>
              <textarea
                rows={3}
                placeholder="Deal requirements / details..."
                value={newLead.details}
                onChange={(e) => setNewLead({ ...newLead, details: e.target.value })}
                className="w-full bg-[#090d16] border border-gray-800 rounded-lg px-3 py-2 text-white"
              />
              <button
                type="submit"
                disabled={savingNew}
                className="w-full bg-sky-600 hover:bg-sky-500 text-white font-semibold py-2 rounded-lg"
              >
                {savingNew ? 'Saving...' : 'Create Lead'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
