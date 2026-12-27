/** Retention windows in days. Operators apply these with the export and delete tools. */
export const retention = {
  waitlistDays: 730,
  contactDays: 730,
  auditDays: 1825,
  documentDays: 1825,
  privacyRequestDays: 1825,
  reminderDays: 730,
} as const;
