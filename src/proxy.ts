import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyJWT } from '@/lib/jwt';

export async function proxy(req: NextRequest) {
  const token = req.cookies.get('admin_token')?.value;
  const isAuthPage = req.nextUrl.pathname.startsWith('/login');
  const isApiAuthRoute = req.nextUrl.pathname.startsWith('/api/auth');

  // Ignored paths
  if (
    req.nextUrl.pathname.startsWith('/_next') ||
    req.nextUrl.pathname.startsWith('/__nextjs') ||
    req.nextUrl.pathname.startsWith('/favicon.ico') ||
    req.nextUrl.pathname.startsWith('/public') ||
    /\.(?:svg|png|jpg|jpeg|gif|webp|woff|woff2|ico|css|js)$/i.test(req.nextUrl.pathname)
  ) {
    return NextResponse.next();
  }

  // If user has no valid token
  let error = false;
  try {
    if (!token) throw new Error('No token');
    const payload = await verifyJWT(token);
    if (!payload) throw new Error('Invalid token');
  } catch {
    error = true;
  }

  if (error) {
    // API route unauthenticated access -> return 401
    if (req.nextUrl.pathname.startsWith('/api/') && !isApiAuthRoute) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    // Page access -> redirect to /login
    if (!isAuthPage && !isApiAuthRoute) {
      return NextResponse.redirect(new URL('/login', req.url));
    }
  }

  // If user is already authenticated but tries to visit the login page
  if (!error && isAuthPage) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|__nextjs|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff|woff2)$).*)'],
};
