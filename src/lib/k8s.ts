import fs from 'node:fs';
import https from 'node:https';
import http from 'node:http';

const SA_TOKEN_PATH = '/var/run/secrets/kubernetes.io/serviceaccount/token';
const SA_CA_PATH = '/var/run/secrets/kubernetes.io/serviceaccount/ca.crt';

export type ClusterId = 'oci' | 'azure';

export interface K8sCallResult<T = unknown> {
  ok: boolean;
  configured: boolean;
  status: number;
  data: T | null;
  error?: string;
}

export function isClusterId(value: string): value is ClusterId {
  return value === 'oci' || value === 'azure';
}

function parseCaBuffer(raw?: string): Buffer | undefined {
  const val = (raw || '').trim();
  if (!val) return undefined;
  if (val.includes('BEGIN CERTIFICATE')) {
    return Buffer.from(val, 'utf8');
  }
  try {
    const decoded = Buffer.from(val, 'base64').toString('utf8');
    if (decoded.includes('BEGIN CERTIFICATE')) {
      return Buffer.from(decoded, 'utf8');
    }
  } catch {
    // fallback to utf8 buffer
  }
  return Buffer.from(val, 'utf8');
}

function getK8sConfig(cluster: ClusterId = 'oci'): { apiUrl: string; token: string; ca?: Buffer } | null {
  if (cluster === 'azure') {
    const azureUrl = (process.env.AZURE_K8S_API_SERVER || '').trim();
    const azureToken = (process.env.AZURE_K8S_TOKEN || '').trim();
    if (!azureUrl || !azureToken) {
      return null;
    }
    return {
      apiUrl: azureUrl.replace(/\/$/, ''),
      token: azureToken,
      ca: parseCaBuffer(process.env.AZURE_K8S_CA_CERT),
    };
  }

  const envToken = (process.env.K8S_SERVICEACCOUNT_TOKEN || '').trim();
  const envUrl = (process.env.K8S_API_SERVER || '').trim();

  let token = envToken;
  if (!token && fs.existsSync(SA_TOKEN_PATH)) {
    try {
      token = fs.readFileSync(SA_TOKEN_PATH, 'utf8').trim();
    } catch {
      token = '';
    }
  }

  if (!token) {
    return null;
  }

  const apiUrl = (envUrl || 'https://kubernetes.default.svc').replace(/\/$/, '');
  let ca: Buffer | undefined = parseCaBuffer(process.env.K8S_CA_CERT);
  if (!ca && fs.existsSync(SA_CA_PATH)) {
    try {
      ca = fs.readFileSync(SA_CA_PATH);
    } catch {
      ca = undefined;
    }
  }

  return { apiUrl, token, ca };
}

export function hasClusterConfig(cluster: ClusterId): boolean {
  return getK8sConfig(cluster) !== null;
}

export async function k8sRequest<T = unknown>(
  apiPath: string,
  options: {
    cluster?: ClusterId;
    method?: string;
    body?: string;
    contentType?: string;
    rawText?: boolean;
    timeoutMs?: number;
  } = {}
): Promise<K8sCallResult<T>> {
  const cluster = options.cluster || 'oci';
  const cfg = getK8sConfig(cluster);
  if (!cfg) {
    return {
      ok: false,
      configured: false,
      status: 0,
      data: null,
      error:
        cluster === 'azure'
          ? 'Azure cluster not linked yet (AZURE_K8S_API_SERVER / AZURE_K8S_TOKEN unset)'
          : 'Not running inside Kubernetes cluster with mounted ServiceAccount',
    };
  }

  const targetUrl = new URL(apiPath, cfg.apiUrl);
  const isHttps = targetUrl.protocol === 'https:';
  const transport = isHttps ? https : http;
  const timeoutMs = options.timeoutMs ?? 4500;

  return new Promise<K8sCallResult<T>>((resolve) => {
    const req = transport.request(
      targetUrl,
      {
        method: options.method || 'GET',
        ca: cfg.ca,
        timeout: timeoutMs,
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          Accept: options.rawText ? 'text/plain' : 'application/json',
          ...(options.body ? { 'Content-Type': options.contentType || 'application/json' } : {}),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          const status = res.statusCode || 0;
          const ok = status >= 200 && status < 300;
          if (options.rawText) {
            resolve({
              ok,
              configured: true,
              status,
              data: (text as unknown) as T,
              error: ok ? undefined : `HTTP ${status}: ${text.slice(0, 200)}`,
            });
            return;
          }

          let parsed: T | null = null;
          if (text) {
            try {
              parsed = JSON.parse(text) as T;
            } catch {
              parsed = null;
            }
          }
          resolve({
            ok,
            configured: true,
            status,
            data: parsed,
            error: ok ? undefined : `HTTP ${status}`,
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Kubernetes API timeout'));
    });

    req.on('error', (err) => {
      resolve({
        ok: false,
        configured: true,
        status: 0,
        data: null,
        error: err.message,
      });
    });

    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

export async function k8sServiceProxyRequest<T = unknown>(
  cluster: ClusterId,
  namespace: string,
  serviceName: string,
  port: number,
  servicePath: string,
  options: { method?: string; body?: string; timeoutMs?: number } = {}
): Promise<K8sCallResult<T>> {
  const cleanPath = servicePath.startsWith('/') ? servicePath : `/${servicePath}`;
  const proxyPath = `/api/v1/namespaces/${encodeURIComponent(namespace)}/services/${encodeURIComponent(serviceName)}:${port}/proxy${cleanPath}`;
  return k8sRequest<T>(proxyPath, {
    cluster,
    method: options.method || 'GET',
    body: options.body,
    timeoutMs: options.timeoutMs ?? 3000,
  });
}

export function isSafeK8sName(name: string): boolean {
  return /^[a-z0-9]([-a-z0-9.]{0,251}[a-z0-9])?$/.test(name);
}

export function parseK8sCpuCores(raw?: string): number | null {
  const s = (raw || '').trim();
  if (!s) return null;
  if (s.endsWith('n')) {
    const v = parseFloat(s.slice(0, -1));
    return Number.isFinite(v) ? +(v / 1e9).toFixed(3) : null;
  }
  if (s.endsWith('u')) {
    const v = parseFloat(s.slice(0, -1));
    return Number.isFinite(v) ? +(v / 1e6).toFixed(3) : null;
  }
  if (s.endsWith('m')) {
    const v = parseFloat(s.slice(0, -1));
    return Number.isFinite(v) ? +(v / 1000).toFixed(3) : null;
  }
  const v = parseFloat(s);
  return Number.isFinite(v) ? +v.toFixed(3) : null;
}

export function parseK8sMemoryGb(raw?: string): number | null {
  const s = (raw || '').trim();
  if (!s) return null;
  const factors: Array<[string, number]> = [
    ['Ki', 1024],
    ['Mi', 1024 ** 2],
    ['Gi', 1024 ** 3],
    ['Ti', 1024 ** 4],
    ['K', 1000],
    ['M', 1000 ** 2],
    ['G', 1000 ** 3],
    ['T', 1000 ** 4],
  ];
  for (let i = 0; i < factors.length; i++) {
    const [suffix, mult] = factors[i];
    if (s.endsWith(suffix)) {
      const v = parseFloat(s.slice(0, -suffix.length));
      return Number.isFinite(v) ? +((v * mult) / 1024 ** 3).toFixed(2) : null;
    }
  }
  const bytes = parseFloat(s);
  return Number.isFinite(bytes) ? +(bytes / 1024 ** 3).toFixed(2) : null;
}
