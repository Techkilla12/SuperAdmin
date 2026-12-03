import type { Metadata } from 'next';
import './globals.css';
import AppShell from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'Techkilla SuperAdmin Console',
  description: 'Unified Operations, Techkilla CRM/Backend, n8n, ShadowFix Incidents, and Live Telemetry',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#090d16] text-gray-200 min-h-screen">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
