import { NextRequest, NextResponse } from 'next/server';
import { ClusterId, isClusterId, isSafeK8sName, k8sRequest } from '@/lib/k8s';

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { namespace?: string; name?: string; cluster?: string };
  const namespace = (body.namespace || '').trim();
  const name = (body.name || '').trim();
  const rawCluster = (body.cluster || 'oci').trim().toLowerCase();
  const cluster: ClusterId = isClusterId(rawCluster) ? rawCluster : 'oci';

  if (!isSafeK8sName(namespace) || !isSafeK8sName(name)) {
    return NextResponse.json(
      { error: 'Valid Kubernetes namespace and deployment name required.' },
      { status: 400 }
    );
  }

  const patchBody = JSON.stringify({
    spec: {
      template: {
        metadata: {
          annotations: {
            'kubectl.kubernetes.io/restartedAt': new Date().toISOString(),
          },
        },
      },
    },
  });

  const res = await k8sRequest(
    `/apis/apps/v1/namespaces/${encodeURIComponent(namespace)}/deployments/${encodeURIComponent(name)}`,
    {
      cluster,
      method: 'PATCH',
      contentType: 'application/strategic-merge-patch+json',
      body: patchBody,
    }
  );

  if (!res.ok) {
    return NextResponse.json(
      { ok: false, error: res.error || 'Rollout restart failed' },
      { status: res.status || 503 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: `Triggered rolling restart on ${cluster.toUpperCase()} for ${namespace}/${name}`,
  });
}
