# Techkilla SuperAdmin Console 🚀

Unified operations, user backend management, and live observability suite for **Techkilla Platform** and **ShadowFix Log Telemetry**.

Built with **Next.js 14**, **Tailwind CSS**, and **TypeScript**, specifically integrated with the **Oracle Cloud K3s Cluster** and **Vector Log Router** provisioned in `techkilla-infra`.

---

## 🎯 Architecture & Integration Scope

1. **Techkilla Platform Operations ("Techkilla Ka Sab Kuch")**:
   - **User Backend & Accounts** (`/techkilla/users`): Manage Techkilla platform user accounts, authentication roles, access tokens, and session activity.
   - **Core Backend & Services** (`/techkilla/backend`): Health status, API routes latency, PostgreSQL connection pool, and Redis caching.
   - **n8n Automation Engine** (`/techkilla/n8n`): Self-hosted workflow triggers, execution logs, and webhook management.
2. **ShadowFix Remote Telemetry Stream ("ShadowFix Ke Sirf Logs")**:
   - ShadowFix user management is decoupled and handled by ShadowFix's dedicated admin panel.
   - This SuperAdmin console monitors all live `shadowfix-api` and `shadowfix-worker` stdout/stderr JSON logs, active incident remediation traces, E2B sandbox verification events, and GitHub PR logs via real-time WebSocket.
3. **Cluster Health & Observability**:
   - Live metrics from Oracle Cloud Mumbai ARM node (4 OCPUs, 24 GB RAM, 120 GB NVMe).
   - Redis queue depths and infrastructure telemetry.

---

## 🔒 Zero Hardcoding & Security Guardrails

- All endpoints and tokens are configurable via `.env.local` or environment variables.
- Memory-safe ring buffer (max 1000 logs in DOM) prevents browser tab freezes or memory exhaustion during high log throughput.
- Zero raw database exposure: All requests route through the Next.js Backend-For-Frontend (BFF) proxy to internal Kubernetes DNS.

---

## ⚡ Quickstart

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local

# 3. Run development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

---

## 🐳 Docker Production Build

```bash
# Multi-arch ARM64 build
docker build -t techkilla-superadmin .
docker run -p 3000:3000 --env-file .env.local techkilla-superadmin
```
