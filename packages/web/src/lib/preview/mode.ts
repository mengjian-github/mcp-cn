/** Shared build-time boundary. Never derive preview mode from request parameters. */
export const PREVIEW_FIXTURE_ID = 'mcp-cn-zh-filesystem-v1';

const buildMode = process.env.NEXT_PUBLIC_SHIPSITE_PREVIEW;
const buildRevision = process.env.NEXT_PUBLIC_SHIPSITE_PREVIEW_REVISION;
const server = typeof window === 'undefined';
const runtimeMode = server ? process.env.SHIPSITE_PREVIEW : undefined;
const runtimeRevision = server ? process.env.SHIPSITE_PREVIEW_REVISION : undefined;
const runtimeFixture = server ? process.env.SHIPSITE_PREVIEW_FIXTURE_ID : undefined;

// A partial or malformed configuration is still isolated, never production.
export const isPreview = [buildMode, buildRevision, runtimeMode, runtimeRevision, runtimeFixture]
  .some((value) => value !== undefined);

function enabled(value: string | undefined): boolean {
  return value === '1' || value === 'true' || value === 'isolated';
}

function resolveIdentity() {
  if (!enabled(buildMode) || !buildRevision || !/^[a-f0-9]{40}$/.test(buildRevision)) {
    return null;
  }
  if (server && (
    (runtimeMode !== undefined && !enabled(runtimeMode)) ||
    runtimeRevision !== buildRevision ||
    (runtimeFixture !== undefined && runtimeFixture !== PREVIEW_FIXTURE_ID)
  )) {
    return null;
  }
  return Object.freeze({
    mode: 'isolated' as const,
    revision: buildRevision,
    fixtureId: PREVIEW_FIXTURE_ID,
    dataSource: 'local' as const,
    readOnly: true as const,
  });
}

export const previewIdentity = resolveIdentity();

export function requirePreviewIdentity() {
  if (!isPreview || !previewIdentity) {
    throw new Error('隔离预览身份无效，已停止读取数据');
  }
  return previewIdentity;
}
