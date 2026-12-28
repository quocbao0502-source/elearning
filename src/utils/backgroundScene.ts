import type { SiteContentConfig } from '../types/quiz';

/**
 * Determines whether the built-in per-page EVN illustrated scenic backgrounds
 * should render. Falls back to true when "image" mode has no custom URL.
 */
export function shouldRenderScenicBackground(
  siteContent: Pick<
    SiteContentConfig,
    'backgroundMode' | 'backgroundImageUrl'
  >
): boolean {
  if (siteContent.backgroundMode === 'default') return true;
  if (
    siteContent.backgroundMode === 'image' &&
    !siteContent.backgroundImageUrl.trim()
  ) {
    return true;
  }
  return false;
}
