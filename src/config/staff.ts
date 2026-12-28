/**
 * Operator emails for the back office.
 * Admins stay the private-app owner and team admins.
 * Add operator addresses here or in OPERATOR_EMAILS, comma-separated.
 */
export const staff = {
  operatorEmails: [] as string[],
} as const;

export function operatorEmails(): string[] {
  const fromEnv = (process.env.OPERATOR_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set([...staff.operatorEmails.map((value) => value.toLowerCase()), ...fromEnv])];
}

/** Back-office allowlist. Production sets ADMIN_EMAILS. */
export function adminEmails(): string[] {
  return [...new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean),
  )];
}
