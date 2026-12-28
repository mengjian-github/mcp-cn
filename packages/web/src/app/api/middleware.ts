import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
 
// This function can be marked `async` if using `await` inside
export function middleware(request: NextRequest) {
  // Let the site's own Worker own /api/_site/* (site_events route) instead of redirecting it.
  if (request.nextUrl.pathname.startsWith('/api/_site/')) {
    return NextResponse.next()
  }
  return NextResponse.redirect(new URL('/home', request.url))
}
 
// See "Matching Paths" below to learn more
export const config = {
  matcher: '/api/:path*',
}