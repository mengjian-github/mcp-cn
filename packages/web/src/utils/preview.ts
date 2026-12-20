/**
 * Preview-mode detection for the standard preview channel.
 *
 * The platform's isolated preview sets this marker at deploy time; production
 * deployments never set it, so every guard below is a no-op there.
 */
export const isPreview =
  process.env.NEXT_PUBLIC_PREVIEW === '1' ||
  process.env.NEXT_PUBLIC_PREVIEW === 'true' ||
  process.env.VERCEL_ENV === 'preview' ||
  process.env.NODE_ENV === 'preview';

/** Routes preview is allowed to serve (reads only, fixture-backed). */
export const PREVIEW_ALLOWED_API_ROUTES = [
  '/api/servers',
  '/api/servers/get_details',
  '/api/meta_info/get_tools',
  '/api/version',
] as const;

/** Read-only HTTP methods permitted in preview. */
export const PREVIEW_ALLOWED_METHODS = ['GET', 'HEAD'] as const;

/** Returns true when the given API pathname is allowed to run in preview. */
export function isPreviewAllowedRoute(pathname: string): boolean {
  return (PREVIEW_ALLOWED_API_ROUTES as readonly string[]).includes(pathname);
}

/** Returns true when the given HTTP method is read-only (allowed in preview). */
export function isPreviewAllowedMethod(method: string): boolean {
  return (PREVIEW_ALLOWED_METHODS as readonly string[]).includes(
    method.toUpperCase(),
  );
}
