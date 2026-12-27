import { NextRequest, NextResponse } from 'next/server';
import {
  createSessionCookieValue,
  SESSION_COOKIE_NAME,
  verifyAdminCredentials,
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    let body: { email?: string; password?: string };
    try {
      body = (await req.json()) as { email?: string; password?: string };
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }
    const email = body.email || '';
    const password = body.password || '';

    const check = await verifyAdminCredentials(email, password);
    if (!check.ok) {
      return NextResponse.json(
        { success: false, error: check.error || 'Unauthorized' },
        { status: 401 }
      );
    }

    const cookieVal = await createSessionCookieValue(check.email || 'admin@techkilla.com');
    const response = NextResponse.json({
      success: true,
      email: check.email,
    });

    response.cookies.set(SESSION_COOKIE_NAME, cookieVal, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: 'Login failed. Please try again.' },
      { status: 500 }
    );
  }
}
