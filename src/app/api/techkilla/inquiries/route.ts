import { NextRequest, NextResponse } from 'next/server';
import { fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';

export async function POST(req: NextRequest) {
  const { techkillaBackend } = getClusterUrls();
  const body = await req.json();

  const res = await fetchUpstreamJson<Record<string, unknown>>(
    `${techkillaBackend}/api/v1/inquiries`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

  return NextResponse.json(res.data || { success: res.ok, error: res.error }, {
    status: res.status || 503,
  });
}
