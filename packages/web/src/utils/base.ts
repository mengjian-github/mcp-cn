/**
 * Extracts the package name from a package URL by removing known registry prefixes.
 * @param packageUrl The URL of the package
 * @returns The extracted package name
 */
export const getPackageName = (packageUrl: string): string => {
  if (!packageUrl) return '';

  const knownPrefixes = ['https://www.npmjs.com/package/'];

  for (const prefix of knownPrefixes) {
    if (packageUrl.startsWith(prefix)) {
      return packageUrl.substring(prefix.length);
    }
  }

  return packageUrl;
};

/**
 * Candidate previews are marked by the server layout from trusted deployment
 * environment only, never from a hostname or a request header.
 */
export const PREVIEW_MARKER_ATTRIBUTE = 'data-shipsite-preview';

export const getPreviewCandidateId = (): string | null => {
  if (typeof document === 'undefined') return null;
  const marker = document.documentElement.getAttribute(PREVIEW_MARKER_ATTRIBUTE);
  return marker ? marker : null;
};

export const isPreviewBrowser = (): boolean => getPreviewCandidateId() !== null;

export class PreviewRequestBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PreviewRequestBlockedError';
  }
}

/**
 * Application data always travels through the candidate-local /api path. In a
 * preview the request additionally bypasses every browser cache and fails
 * closed instead of falling back to a live application or data origin.
 * Production requests keep their original options.
 */
export const applicationFetch = (
  path: string,
  init?: RequestInit,
): Promise<Response> => {
  if (!path.startsWith('/api/')) {
    return Promise.reject(
      new PreviewRequestBlockedError(
        `Application data must use a candidate-local /api path: ${path}`,
      ),
    );
  }

  if (!isPreviewBrowser()) {
    return fetch(path, init);
  }

  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  if (!origin) {
    return Promise.reject(
      new PreviewRequestBlockedError('Preview application data has no candidate origin'),
    );
  }

  const target = new URL(path, origin);
  if (target.origin !== origin) {
    return Promise.reject(
      new PreviewRequestBlockedError(
        `Preview application data must stay on the candidate origin: ${path}`,
      ),
    );
  }

  const headers = new Headers(init?.headers);
  headers.set('Cache-Control', 'no-cache, no-store');
  headers.set('Pragma', 'no-cache');

  return fetch(target.pathname + target.search, {
    ...init,
    headers,
    cache: 'no-store',
    credentials: 'same-origin',
    redirect: 'error',
  });
};
