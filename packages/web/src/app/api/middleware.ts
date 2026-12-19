import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { isPreview, previewIdentity } from '@/lib/preview/mode'
 
// This function can be marked `async` if using `await` inside
export function middleware(request: NextRequest) {
  if (isPreview) {
    const allowed = [
      '/api/preview-identity', '/api/servers', '/api/servers/get_details',
      '/api/meta_info/get_tools', '/api/version',
    ];
    if (!previewIdentity || !allowed.includes(request.nextUrl.pathname) ||
        !['GET', 'HEAD'].includes(request.method)) {
      return new NextResponse(null, {
        status: previewIdentity ? 403 : 503,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL('/home', request.url))
}
 
// See "Matching Paths" below to learn more
export const config = {
  matcher: '/api/:path*',
}