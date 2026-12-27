/** Confirmed public bylines and publication dates for the launch pages. */
export const editorial = {
  author: "Sandile Phensulo",
  reviewer: "Sandile Phensulo",
  publishedDate: "2026-12-27",
  authorConfirmed: true,
  reviewerConfirmed: true,
  publishedDateConfirmed: true,
} as const;

/** Direct CSD registration is confirmed free of charge. The guide is published and indexable. */
export const csdGuide = {
  path: "/guides/csd-registration",
  draft: false,
  index: true,
} as const;

export function csdGuidePublished(): boolean {
  return !csdGuide.draft;
}
