import { NextRequest, NextResponse } from 'next/server';
import { fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';
import { ClusterId, hasClusterConfig, k8sRequest, k8sServiceProxyRequest } from '@/lib/k8s';

interface K8sJobItem {
  metadata?: { name?: string; creationTimestamp?: string };
  status?: {
    active?: number;
    succeeded?: number;
    failed?: number;
    completionTime?: string;
  };
}

interface K8sCronJobItem {
  metadata?: { name?: string };
  spec?: { suspend?: boolean; jobTemplate?: Record<string, unknown> };
  status?: { lastScheduleTime?: string };
}

interface OllamaTagsResponse {
  models?: Array<{ name?: string; size?: number; modified_at?: string }>;
}

interface AddonProbeSpec {
  id: string;
  name: string;
  suite: string;
  namespace: string;
  service: string;
  port: number;
  path: string;
  localUrl: string;
  publicUrl: string;
  deployCommand: string;
  accept404?: boolean;
}

const ALLOWED_QA_CRONJOBS: Record<'maestro' | 'evomaster', string> = {
  maestro: 'maestro-runner',
  evomaster: 'evomaster-fuzzer',
};

function toAddonStatus(ok: boolean, status: number): 'online' | 'degraded' | 'offline' {
  if (ok) return 'online';
  if (status >= 400) return 'degraded';
  return 'offline';
}

async function probeAddon<T = unknown>(spec: AddonProbeSpec, azureConfigured: boolean) {
  if (azureConfigured) {
    const start = Date.now();
    const proxyRes = await k8sServiceProxyRequest<T>(
      'azure',
      spec.namespace,
      spec.service,
      spec.port,
      spec.path,
      { timeoutMs: 2200 }
    );
    const ok = proxyRes.ok || Boolean(spec.accept404 && proxyRes.status === 404);
    if (ok || proxyRes.status > 0) {
      return {
        cluster: 'azure' as ClusterId,
        ok,
        status: proxyRes.status,
        latencyMs: Date.now() - start,
        data: proxyRes.data,
        error: ok ? undefined : proxyRes.error,
      };
    }
  }

  const localRes = await fetchUpstreamJson<T>(`${spec.localUrl}${spec.path}`, {}, 1800);
  const localOk = localRes.ok || Boolean(spec.accept404 && localRes.status === 404);
  return {
    cluster: 'oci' as ClusterId,
    ok: localOk,
    status: localRes.status,
    latencyMs: localRes.latencyMs,
    data: localRes.data,
    error: localOk ? undefined : localRes.error,
  };
}

export async function GET() {
  const urls = getClusterUrls();
  const azureConfigured = hasClusterConfig('azure');
  const qaCluster: ClusterId = azureConfigured ? 'azure' : 'oci';

  const specs: AddonProbeSpec[] = [
    {
      id: 'chatwoot',
      name: 'Chatwoot Support Desk',
      suite: 'Growth & Comms',
      namespace: 'growth-suite',
      service: 'chatwoot-web',
      port: 3000,
      path: '/api',
      localUrl: urls.chatwoot,
      publicUrl: process.env.NEXT_PUBLIC_CHATWOOT_URL || '',
      deployCommand: 'make azure-deploy-addons',
    },
    {
      id: 'postiz',
      name: 'Postiz Social Scheduler',
      suite: 'Growth & Comms',
      namespace: 'growth-suite',
      service: 'postiz',
      port: 5000,
      path: '/',
      localUrl: urls.postiz,
      publicUrl: process.env.NEXT_PUBLIC_POSTIZ_URL || '',
      deployCommand: 'make azure-deploy-addons',
    },
    {
      id: 'notifuse',
      name: 'Notifuse Campaigns',
      suite: 'Growth & Comms',
      namespace: 'growth-suite',
      service: 'notifuse',
      port: 8080,
      path: '/healthz',
      localUrl: urls.notifuse,
      publicUrl: process.env.NEXT_PUBLIC_NOTIFUSE_URL || '',
      deployCommand: 'make azure-deploy-addons',
    },
    {
      id: 'webmail',
      name: 'Roundcube Webmail',
      suite: 'Growth & Comms',
      namespace: 'growth-suite',
      service: 'webmail',
      port: 80,
      path: '/',
      localUrl: urls.webmail,
      publicUrl: process.env.NEXT_PUBLIC_WEBMAIL_URL || '',
      deployCommand: 'make azure-deploy-addons',
    },
    {
      id: 'firecrawl',
      name: 'Firecrawl Web Scraper',
      suite: 'AI & Scraping',
      namespace: 'ai-services',
      service: 'firecrawl-api',
      port: 3002,
      path: '/',
      localUrl: urls.firecrawl,
      publicUrl: process.env.NEXT_PUBLIC_FIRECRAWL_URL || '',
      deployCommand: 'make azure-deploy-addons',
      accept404: true,
    },
    {
      id: 'haystack',
      name: 'Haystack / Hayhooks API',
      suite: 'AI & Scraping',
      namespace: 'ai-services',
      service: 'hayhooks',
      port: 1416,
      path: '/status',
      localUrl: urls.haystack,
      publicUrl: process.env.NEXT_PUBLIC_HAYSTACK_URL || '',
      deployCommand: 'make azure-deploy-addons',
    },
    {
      id: 'ollama',
      name: 'Ollama Local LLM',
      suite: 'AI & Scraping',
      namespace: 'ai-services',
      service: 'ollama',
      port: 11434,
      path: '/api/tags',
      localUrl: urls.ollama,
      publicUrl: '',
      deployCommand: 'make azure-deploy-addons',
    },
    {
      id: 'agent-qa',
      name: 'Agent QA Browser Runner',
      suite: 'QA Automation',
      namespace: 'qa-runners',
      service: 'agent-qa',
      port: 8090,
      path: '/health',
      localUrl: urls.agentQa,
      publicUrl: '',
      deployCommand: 'make azure-deploy-addons',
    },
  ];

  const [probeResults, qaJobsRes, qaCronJobsRes] = await Promise.all([
    Promise.all(specs.map((spec) => probeAddon(spec, azureConfigured))),
    k8sRequest<{ items?: K8sJobItem[] }>('/apis/batch/v1/namespaces/qa-runners/jobs', {
      cluster: qaCluster,
      timeoutMs: 2500,
    }),
    k8sRequest<{ items?: K8sCronJobItem[] }>('/apis/batch/v1/namespaces/qa-runners/cronjobs', {
      cluster: qaCluster,
      timeoutMs: 2500,
    }),
  ]);

  const services = specs.map((spec, idx) => {
    const res = probeResults[idx];
    return {
      id: spec.id,
      name: spec.name,
      suite: spec.suite,
      namespace: spec.namespace,
      cluster: res.cluster,
      status: toAddonStatus(res.ok, res.status),
      latencyMs: res.latencyMs,
      internalUrl: spec.localUrl,
      publicUrl: spec.publicUrl,
      deployCommand: spec.deployCommand,
      error: res.error,
    };
  });

  const ollamaIndex = specs.findIndex((s) => s.id === 'ollama');
  const ollamaData = ollamaIndex >= 0 ? (probeResults[ollamaIndex].data as OllamaTagsResponse | null) : null;
  const ollamaModels = (ollamaData?.models || []).map((m) => ({
    name: m.name || 'unknown',
    sizeMb: m.size ? Math.round(m.size / (1024 * 1024)) : null,
  }));

  const cronJobs = (qaCronJobsRes.data?.items || []).map((cj) => ({
    name: cj.metadata?.name || 'unknown',
    suspended: Boolean(cj.spec?.suspend),
    lastScheduleTime: cj.status?.lastScheduleTime || null,
  }));

  const jobs = (qaJobsRes.data?.items || [])
    .slice()
    .sort((a, b) =>
      (b.metadata?.creationTimestamp || '').localeCompare(a.metadata?.creationTimestamp || '')
    )
    .slice(0, 12)
    .map((j) => {
      const active = j.status?.active || 0;
      const succeeded = j.status?.succeeded || 0;
      const failed = j.status?.failed || 0;
      const state = active > 0 ? 'Running' : succeeded > 0 ? 'Succeeded' : failed > 0 ? 'Failed' : 'Pending';
      return {
        cluster: qaCluster,
        name: j.metadata?.name || 'unknown',
        state,
        createdAt: j.metadata?.creationTimestamp || null,
        completionTime: j.status?.completionTime || null,
      };
    });

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    targetCluster: qaCluster,
    azureConfigured,
    k8sConnected: qaJobsRes.configured && (qaJobsRes.ok || qaCronJobsRes.ok),
    services,
    ollamaModels,
    qaRunners: {
      cronJobs,
      recentJobs: jobs,
    },
  });
}

export async function POST(req: NextRequest) {
  let body: { action?: string; url?: string; tool?: string; cluster?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const urls = getClusterUrls();
  const targetCluster: ClusterId =
    body.cluster === 'oci' || body.cluster === 'azure'
      ? body.cluster
      : hasClusterConfig('azure')
      ? 'azure'
      : 'oci';

  if (body.action === 'agent_qa_audit') {
    const targetUrl = (body.url || '').trim();
    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
      return NextResponse.json({ error: 'Provide a valid http:// or https:// URL' }, { status: 400 });
    }
    if (targetCluster === 'azure') {
      const proxyAudit = await k8sServiceProxyRequest(
        'azure',
        'qa-runners',
        'agent-qa',
        8090,
        '/audit',
        {
          method: 'POST',
          body: JSON.stringify({ url: targetUrl }),
          timeoutMs: 25000,
        }
      );
      return NextResponse.json(
        proxyAudit.data || { error: proxyAudit.error || 'Azure Agent QA service unreachable' },
        { status: proxyAudit.ok ? 200 : proxyAudit.status || 502 }
      );
    }

    const auditRes = await fetchUpstreamJson(
      `${urls.agentQa}/audit`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      },
      25000
    );
    return NextResponse.json(
      auditRes.data || { error: auditRes.error || 'Agent QA service unreachable' },
      { status: auditRes.ok ? 200 : auditRes.status || 502 }
    );
  }

  if (body.action === 'trigger_qa_job') {
    const tool = body.tool === 'maestro' || body.tool === 'evomaster' ? body.tool : null;
    if (!tool) {
      return NextResponse.json({ error: 'Invalid tool (use maestro or evomaster)' }, { status: 400 });
    }
    const cronName = ALLOWED_QA_CRONJOBS[tool];
    const cjRes = await k8sRequest<K8sCronJobItem>(
      `/apis/batch/v1/namespaces/qa-runners/cronjobs/${cronName}`,
      { cluster: targetCluster }
    );
    if (!cjRes.ok || !cjRes.data?.spec?.jobTemplate) {
      return NextResponse.json(
        {
          error:
            cjRes.error ||
            `CronJob ${cronName} not deployed in ${targetCluster.toUpperCase()} qa-runners`,
        },
        { status: cjRes.status || 404 }
      );
    }

    const jobName = `${tool}-ui-${Math.floor(Date.now() / 1000)}`;
    const jobTemplate = cjRes.data.spec.jobTemplate as {
      spec?: Record<string, unknown>;
      metadata?: { labels?: Record<string, string> };
    };
    const jobPayload = {
      apiVersion: 'batch/v1',
      kind: 'Job',
      metadata: {
        name: jobName,
        namespace: 'qa-runners',
        labels: {
          ...(jobTemplate.metadata?.labels || {}),
          'triggered-by': 'superadmin-ui',
        },
      },
      spec: jobTemplate.spec || {},
    };

    const createRes = await k8sRequest('/apis/batch/v1/namespaces/qa-runners/jobs', {
      cluster: targetCluster,
      method: 'POST',
      body: JSON.stringify(jobPayload),
    });

    if (!createRes.ok) {
      return NextResponse.json(
        { error: createRes.error || 'Failed to launch QA Job' },
        { status: createRes.status || 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      cluster: targetCluster,
      jobName,
      namespace: 'qa-runners',
      tool,
    });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
