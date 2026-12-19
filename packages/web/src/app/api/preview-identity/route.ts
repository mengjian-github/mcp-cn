import { assertPreviewFixtures } from '@/lib/preview/fixtures';
import { previewJson, previewUnavailable } from '@/lib/preview/http';
import { isPreview, previewIdentity } from '@/lib/preview/mode';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isPreview) return previewJson({ code: 404, message: 'Not found' }, 404);
  if (!previewIdentity) return previewUnavailable();
  try {
    assertPreviewFixtures();
  } catch {
    return previewUnavailable();
  }
  return previewJson(previewIdentity);
}
