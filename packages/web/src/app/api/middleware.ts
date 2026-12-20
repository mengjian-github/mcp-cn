import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import {
  isPreview,
  isPreviewAllowedMethod,
  isPreviewAllowedRoute,
} from '@/utils/preview'
 
// This function can be marked `async` if using `await` inside
export function middleware(request: NextRequest) {
  if (isPreview) {
    // Preview serves preview-only local data: no writes, no non-read routes.
    if (
      !isPreviewAllowedRoute(request.nextUrl.pathname) ||
      !isPreviewAllowedMethod(request.method)
    ) {
      return new NextResponse(null, {
        status: 403,
        headers: { 'Cache-Control': 'no-store' },
      })
    }
    return NextResponse.next()
  }
  return NextResponse.redirect(new URL('/home', request.url))
}
 
// See "Matching Paths" below to learn more
export const config = {
  matcher: '/api/:path*',
}