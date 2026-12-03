import { NextRequest, NextResponse } from 'next/server';
import { ClusterId, isClusterId, isSafeK8sName, k8sRequest } from '@/lib/k8s';

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const namespace = (params.get('namespace') || '').trim();
  const pod = (params.get('pod') || '').trim();
  const rawCluster = (params.get('cluster') || 'oci').trim().toLowerCase();
  const cluster: ClusterId = isClusterId(rawCluster) ? rawCluster : 'oci';
  const tailLines = Math.min(500, Math.max(20, parseInt(params.get('tail') || '200', 10) || 200));

  if (!isSafeK8sName(namespace) || !isSafeK8sName(pod)) {
    return NextResponse.json(
      { error: 'Valid namespace and pod name required.' },
      { status: 400 }
    );
  }

  const res = await k8sRequest<string>(
    `/api/v1/namespaces/${encodeURIComponent(namespace)}/pods/${encodeURIComponent(pod)}/log?tailLines=${tailLines}&timestamps=true`,
    { cluster, rawText: true, timeoutMs: 5000 }
  );

  if (!res.ok) {
    return NextResponse.json(
      { ok: false, logs: '', error: res.error || 'Unable to fetch pod logs' },
      { status: res.status || 503 }
    );
  }

  return NextResponse.json({
    ok: true,
    namespace,
    pod,
    logs: res.data || '',
  });
}
