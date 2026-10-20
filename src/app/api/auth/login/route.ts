import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { signJWT } from '@/lib/jwt';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    const trimmedUser = (username || '').trim();
    const expectedUser = process.env.ADMIN_USER?.trim();
    const expectedPass = process.env.ADMIN_PASS?.trim();

    if (!expectedUser || !expectedPass) {
      console.error('[AUTH] ADMIN_USER or ADMIN_PASS is not configured in .env');
      return NextResponse.json({ success: false, error: 'Server authentication misconfigured' }, { status: 500 });
    }

    // Check credentials strictly against configured admin credentials from .env
    const isMatch =
      trimmedUser.toLowerCase() === expectedUser.toLowerCase() &&
      password === expectedPass;

    if (isMatch) {
      const token = await signJWT({ user: expectedUser, role: 'admin' });
      const response = NextResponse.json({ success: true }, { status: 200 });

      // Set cookie securely
      response.cookies.set('admin_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24, // 24 hours
        path: '/',
      });

      return response;
    }

    return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[AUTH] Login server error:', msg);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
