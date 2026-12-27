import { NextRequest, NextResponse } from 'next/server';
import { fetchUpstreamJson, getClusterUrls } from '@/lib/cluster';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { techkillaBackend } = getClusterUrls();
  const apiKey = process.env.TECHKILLA_ADMIN_API_KEY || '';
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'TECHKILLA_ADMIN_API_KEY is not configured' },
      { status: 500 }
    );
  }

  const body = await req.json();
  const res = await fetchUpstreamJson<Record<string, unknown>>(
    `${techkillaBackend}/api/v1/inquiries/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify(body),
    }
  );

  return NextResponse.json(res.data || { success: res.ok, error: res.error }, {
    status: res.status || 503,
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { techkillaBackend } = getClusterUrls();
  const apiKey = process.env.TECHKILLA_ADMIN_API_KEY || '';
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'TECHKILLA_ADMIN_API_KEY is not configured' },
      { status: 500 }
    );
  }

  const res = await fetchUpstreamJson<Record<string, unknown>>(
    `${techkillaBackend}/api/v1/inquiries/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { 'x-api-key': apiKey },
    }
  );

  return NextResponse.json(res.data || { success: res.ok, error: res.error }, {
    status: res.status || 503,
  });
}
