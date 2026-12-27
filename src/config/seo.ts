/**
 * SEO release checks.
 * failBuildOnBrandPlaceholders stays false while the brand name is still being confirmed.
 * Turn it on only after the final name and domain are confirmed.
 */
export const seo = {
  failBuildOnBrandPlaceholders: false,
} as const;
