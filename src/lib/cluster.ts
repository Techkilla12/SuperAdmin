export interface UpstreamResult<T = unknown> {
  ok: boolean;
  status: number;
  latencyMs: number;
  data: T | null;
  error?: string;
}

export function getClusterUrls() {
  return {
    telemetryEngine: (
      process.env.TELEMETRY_ENGINE_INTERNAL_URL ||
      'http://superadmin-telemetry-engine.observability.svc.cluster.local:8080'
    ).replace(/\/$/, ''),
    loki: (
      process.env.LOKI_INTERNAL_URL ||
      'http://loki.observability.svc.cluster.local:3100'
    ).replace(/\/$/, ''),
    prometheus: (
      process.env.PROMETHEUS_INTERNAL_URL ||
      'http://prometheus.observability.svc.cluster.local:9090'
    ).replace(/\/$/, ''),
    techkillaBackend: (
      process.env.TECHKILLA_BACKEND_INTERNAL_URL ||
      'http://techkilla-api.techkilla-prod.svc.cluster.local:8000'
    ).replace(/\/$/, ''),
    shadowfix: (
      process.env.SHADOWFIX_INTERNAL_URL ||
      'http://shadowfix-api.shadowfix-prod.svc.cluster.local:8000'
    ).replace(/\/$/, ''),
    n8n: (
      process.env.N8N_INTERNAL_URL ||
      'http://n8n.core-infra.svc.cluster.local:5678'
    ).replace(/\/$/, ''),
    qdrant: (
      process.env.QDRANT_INTERNAL_URL ||
      'http://qdrant.core-infra.svc.cluster.local:6333'
    ).replace(/\/$/, ''),
    litellm: (
      process.env.LITELLM_INTERNAL_URL ||
      'http://litellm.core-infra.svc.cluster.local:4000'
    ).replace(/\/$/, ''),
    firecrawl: (
      process.env.FIRECRAWL_INTERNAL_URL ||
      'http://firecrawl-api.ai-services.svc.cluster.local:3002'
    ).replace(/\/$/, ''),
    haystack: (
      process.env.HAYSTACK_INTERNAL_URL ||
      'http://hayhooks.ai-services.svc.cluster.local:1416'
    ).replace(/\/$/, ''),
    ollama: (
      process.env.OLLAMA_INTERNAL_URL ||
      'http://ollama.ai-services.svc.cluster.local:11434'
    ).replace(/\/$/, ''),
    chatwoot: (
      process.env.CHATWOOT_INTERNAL_URL ||
      'http://chatwoot-web.growth-suite.svc.cluster.local:3000'
    ).replace(/\/$/, ''),
    postiz: (
      process.env.POSTIZ_INTERNAL_URL ||
      'http://postiz.growth-suite.svc.cluster.local:5000'
    ).replace(/\/$/, ''),
    notifuse: (
      process.env.NOTIFUSE_INTERNAL_URL ||
      'http://notifuse.growth-suite.svc.cluster.local:8080'
    ).replace(/\/$/, ''),
    webmail: (
      process.env.WEBMAIL_INTERNAL_URL ||
      'http://webmail.growth-suite.svc.cluster.local:80'
    ).replace(/\/$/, ''),
    agentQa: (
      process.env.AGENT_QA_INTERNAL_URL ||
      'http://agent-qa.qa-runners.svc.cluster.local:8090'
    ).replace(/\/$/, ''),
    metasol: (
      process.env.METASOL_INTERNAL_URL ||
      'http://54.227.27.206'
    ).replace(/\/$/, ''),
  };
}

export async function fetchUpstreamJson<T = unknown>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 2500
): Promise<UpstreamResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: 'no-store',
    });
    const latencyMs = Date.now() - start;
    const text = await res.text();
    let parsed: T | null = null;
    if (text) {
      try {
        parsed = JSON.parse(text) as T;
      } catch {
        parsed = null;
      }
    }

    return {
      ok: res.ok,
      status: res.status,
      latencyMs,
      data: parsed,
      error: res.ok ? undefined : `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      latencyMs: Date.now() - start,
      data: null,
      error: err instanceof Error ? err.message : 'Request failed',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchPrometheusScalar(
  promBaseUrl: string,
  promql: string
): Promise<number | null> {
  const url = `${promBaseUrl}/api/v1/query?query=${encodeURIComponent(promql)}`;
  const res = await fetchUpstreamJson<{
    status: string;
    data?: { result?: Array<{ value?: [number, string] }> };
  }>(url, {}, 2000);

  if (!res.ok || res.data?.status !== 'success') {
    return null;
  }
  const raw = res.data.data?.result?.[0]?.value?.[1];
  if (!raw) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}
