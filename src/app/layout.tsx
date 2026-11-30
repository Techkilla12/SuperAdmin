import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import { 
  Activity, 
  Terminal, 
  Layers, 
  Server, 
  Cpu, 
  Workflow, 
  Database, 
  Sparkles,
  ShieldAlert
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Techkilla SuperAdmin Console',
  description: 'Unified Platform Management & ShadowFix Log Telemetry',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#090d16] text-gray-200 min-h-screen flex">
        {/* Sidebar */}
        <aside className="w-64 bg-[#0d131f] border-r border-gray-800 flex flex-col fixed inset-y-0 z-30">
          {/* Logo & Brand */}
          <div className="h-16 flex items-center px-6 border-b border-gray-800 gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-600 flex items-center justify-center font-bold text-white shadow-lg shadow-sky-900/50">
              TK
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide text-white">TECHKILLA</div>
              <div className="text-[10px] text-sky-400 font-mono tracking-widest uppercase">SuperAdmin Suite</div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            <div className="px-3 pb-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
              Control Center
            </div>

            <Link
              href="/"
              className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-gray-300 hover:text-white hover:bg-gray-800/60 transition"
            >
              <Activity className="w-4 h-4 text-sky-400" />
              Overview
            </Link>

            <Link
              href="/telemetry"
              className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-gray-300 hover:text-white hover:bg-gray-800/60 transition"
            >
              <Terminal className="w-4 h-4 text-emerald-400" />
              Live Telemetry & Logs
            </Link>

            <div className="pt-4 px-3 pb-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
              Techkilla Ecosystem
            </div>

            <Link
              href="/techkilla/repoiq"
              className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-gray-300 hover:text-white hover:bg-gray-800/60 transition"
            >
              <Layers className="w-4 h-4 text-purple-400" />
              RepoIQ (CodeAtlas)
            </Link>

            <Link
              href="/techkilla/codeforge"
              className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-gray-300 hover:text-white hover:bg-gray-800/60 transition"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              CodeForgeAI
            </Link>

            <Link
              href="/techkilla/foundrly"
              className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-gray-300 hover:text-white hover:bg-gray-800/60 transition"
            >
              <Cpu className="w-4 h-4 text-cyan-400" />
              Foundrly Engine
            </Link>

            <Link
              href="/techkilla/n8n"
              className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-gray-300 hover:text-white hover:bg-gray-800/60 transition"
            >
              <Workflow className="w-4 h-4 text-rose-400" />
              n8n Automations
            </Link>

            <div className="pt-4 px-3 pb-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
              ShadowFix Remote Link
            </div>

            <Link
              href="/telemetry?filter=shadowfix"
              className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-gray-300 hover:text-white hover:bg-gray-800/60 transition"
            >
              <ShieldAlert className="w-4 h-4 text-red-400" />
              ShadowFix Logs Only
            </Link>
          </nav>

          {/* Footer Status */}
          <div className="p-4 border-t border-gray-800 text-[11px] bg-[#0a0f18]">
            <div className="flex items-center justify-between text-gray-400 mb-1">
              <span>Cluster Region:</span>
              <span className="text-white font-mono">ap-mumbai-1</span>
            </div>
            <div className="flex items-center justify-between text-gray-400">
              <span>Node Shape:</span>
              <span className="text-emerald-400 font-mono">ARM64 (24GB)</span>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 ml-64 min-h-screen flex flex-col">
          {/* Top Navbar */}
          <header className="h-16 bg-[#0d131f]/80 backdrop-blur border-b border-gray-800 flex items-center justify-between px-8 sticky top-0 z-20">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-mono text-gray-300">OCI CLUSTER: OPERATIONAL</span>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono text-gray-400">
              <span className="bg-gray-800/70 border border-gray-700 px-2.5 py-1 rounded">
                K3s v1.31.2
              </span>
              <span className="bg-sky-950/60 text-sky-400 border border-sky-800 px-2.5 py-1 rounded">
                Ingress-Nginx HA
              </span>
            </div>
          </header>

          {/* Page View Container */}
          <div className="flex-1 p-8">
            {children}
          </div>
        </main>
      </body>
    </html>
  );
}
