/**
 * Public bylines and publication dates stay unconfirmed until Sandile names them.
 * Keep the placeholders here. Do not print them, and do not invent replacements.
 */
export const editorial = {
  author: "[AUTHOR]",
  reviewer: "[REVIEWER]",
  publishedDate: "[PUBLISHED DATE]",
  authorConfirmed: false,
  reviewerConfirmed: false,
  publishedDateConfirmed: false,
} as const;

/** Direct CSD registration cost is still marked [VERIFY]. Keep the guide out of published builds. */
export const csdGuide = {
  path: "/guides/csd-registration",
  draft: true,
  index: false,
} as const;

export function csdGuidePublished(): boolean {
  return !csdGuide.draft;
}
