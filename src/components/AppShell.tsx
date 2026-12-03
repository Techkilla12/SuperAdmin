'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Terminal,
  Users,
  Server,
  Workflow,
  ShieldAlert,
  Cpu,
  Rocket,
  Boxes,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
}

const CONTROL_CENTER_LINKS: NavItem[] = [
  { href: '/', label: 'Overview', icon: Activity, colorClass: 'text-sky-400' },
  { href: '/deployments', label: 'Deployments & Pods', icon: Rocket, colorClass: 'text-amber-400' },
  { href: '/telemetry', label: 'Live Logs & Loki', icon: Terminal, colorClass: 'text-emerald-400' },
  { href: '/infra', label: 'Cluster & Infra Hub', icon: Cpu, colorClass: 'text-purple-400' },
];

const PLATFORM_LINKS: NavItem[] = [
  { href: '/crm', label: 'CRM & Lead Pipeline', icon: Users, colorClass: 'text-sky-400' },
  { href: '/techkilla/backend', label: 'Core Backend & API', icon: Server, colorClass: 'text-emerald-400' },
  { href: '/techkilla/n8n', label: 'n8n Automations', icon: Workflow, colorClass: 'text-rose-400' },
  { href: '/addons', label: 'AI, Growth & QA Suite', icon: Boxes, colorClass: 'text-indigo-400' },
];

const SHADOWFIX_LINKS: NavItem[] = [
  { href: '/shadowfix', label: 'ShadowFix Hub', icon: ShieldAlert, colorClass: 'text-red-400' },
  { href: '/telemetry?filter=shadowfix', label: 'ShadowFix Logs (Only)', icon: Terminal, colorClass: 'text-amber-400' },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [signingOut, setSigningOut] = useState(false);

  const isLoginPage = pathname === '/login';

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (isLoginPage) return;
    let cancelled = false;
    fetch('/api/auth/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.email) setAdminEmail(data.email);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isLoginPage]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login');
      router.refresh();
    }
  }

  function renderNavGroup(title: string, items: NavItem[]) {
    return (
      <div className="space-y-1">
        <div className="pt-4 first:pt-0 px-3 pb-1.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
          {title}
        </div>
        {items.map((item) => {
          const baseHref = item.href.split('?')[0];
          const isActive =
            baseHref === '/'
              ? pathname === '/'
              : baseHref === '/crm'
              ? pathname === '/crm' || pathname.startsWith('/techkilla/users')
              : pathname === baseHref;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition ${
                isActive
                  ? 'bg-sky-950/60 text-white border border-sky-800/60'
                  : 'text-gray-300 hover:text-white hover:bg-gray-800/60'
              }`}
            >
              <Icon className={`w-4 h-4 ${item.colorClass}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#090d16] text-gray-200">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`w-64 bg-[#0d131f] border-r border-gray-800 flex flex-col fixed inset-y-0 left-0 z-40 transform transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-600 flex items-center justify-center font-bold text-white shadow-lg shadow-sky-900/50">
              TK
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide text-white">TECHKILLA</div>
              <div className="text-[10px] text-sky-400 font-mono tracking-widest uppercase">
                SuperAdmin Suite
              </div>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-gray-400 hover:text-white p-1"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-2 overflow-y-auto">
          {renderNavGroup('Control Center', CONTROL_CENTER_LINKS)}
          {renderNavGroup('Techkilla Platform', PLATFORM_LINKS)}
          {renderNavGroup('ShadowFix Observability', SHADOWFIX_LINKS)}
        </nav>

        <div className="p-4 border-t border-gray-800 text-[11px] bg-[#0a0f18] space-y-2.5">
          <div className="flex items-center justify-between text-gray-400">
            <span>Cluster Region</span>
            <span className="text-white font-mono">ap-mumbai-1</span>
          </div>
          <div className="flex items-center justify-between text-gray-400">
            <span>Node Shape</span>
            <span className="text-emerald-400 font-mono">ARM64 (24GB)</span>
          </div>
          <button
            onClick={handleLogout}
            disabled={signingOut}
            className="w-full mt-2 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-gray-900 hover:bg-red-950/60 border border-gray-800 hover:border-red-800/70 text-gray-300 hover:text-red-300 text-xs font-medium transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            {signingOut ? 'Signing Out...' : 'Sign Out'}
          </button>
        </div>
      </aside>

      <main className="flex-1 lg:ml-64 min-h-screen flex flex-col w-full">
        <header className="h-16 bg-[#0d131f]/85 backdrop-blur border-b border-gray-800 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg bg-gray-800/70 text-gray-300 hover:text-white"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-mono text-gray-300">OCI K3S CONTROL PLANE</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 text-xs font-mono text-gray-400">
            {adminEmail && (
              <span className="hidden md:inline text-gray-300 bg-gray-900 border border-gray-800 px-2.5 py-1 rounded">
                {adminEmail}
              </span>
            )}
            <span className="bg-gray-800/70 border border-gray-700 px-2.5 py-1 rounded">
              K3s v1.31.2
            </span>
            <span className="hidden sm:inline bg-sky-950/60 text-sky-400 border border-sky-800 px-2.5 py-1 rounded">
              Vector + Loki
            </span>
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-8">{children}</div>
      </main>
    </div>
  );
}
