/**
 * Brand, legal identity and visual tokens.
 * Change this file to rename the product, swap the domain, logo or colours.
 * Name and domain are set here. SEO is still confirming the name with Sandile.
 * The domain is not a purchased host yet. SITE_ORIGIN overrides the canonical origin.
 */
export const brand = {
  name: "Propler",
  domain: "propler.co.za",
  logoPath: "/logo.svg",
  legalName: "[PLACEHOLDER: legal entity name — Sandile to confirm]",
  registrationNumber: "[PLACEHOLDER: company registration number — Sandile to confirm]",
  address: "[PLACEHOLDER: physical address — Sandile to confirm]",
  supportEmail: "[PLACEHOLDER: support email — Sandile to confirm]",
  informationOfficer: "[PLACEHOLDER: Information Officer — Sandile to confirm]",
  /**
   * PLACEHOLDER WhatsApp link. Use a generic prefilled message and never put
   * ID numbers or other personal data in the chat text.
   */
  whatsappUrl: "https://wa.me/27000000000?text=Hello%2C%20I%20have%20a%20question.",
  whatsappLabel: "WhatsApp support (placeholder number)",
  supportHours: "[PLACEHOLDER: support hours — Sandile to confirm]",
  /**
   * PLACEHOLDER. Do not publish CIPC accreditation, agent status or any
   * partnership until Sandile confirms it with evidence.
   */
  accreditationClaim: null as string | null,
  accreditationPlaceholder:
    "[PLACEHOLDER: Sandile must confirm any CIPC filing authority, accreditation or partnership before this is published. Until then this site is an independent private service and is not CIPC, SARS, CSD or any government website.]",
  tagline: "Start, run and grow a South African business.",
  colours: {
    text: "#17211e",
    textMuted: "#46534e",
    bg: "#f7f6f1",
    surface: "#ffffff",
    primary: "#0b5d4b",
    primaryHover: "#084738",
    onPrimary: "#ffffff",
    accent: "#f2c14e",
    successSubtle: "#e5f2ec",
    border: "#d9ded8",
    borderControl: "#6b7872",
    focus: "#1d4ed8",
    danger: "#b42318",
    dangerSubtle: "#fdecec",
    warning: "#854d0e",
    warningSubtle: "#fef3c7",
    info: "#1d4ed8",
    infoSubtle: "#eff6ff",
    inverse: "#102a23",
  },
} as const;

export function brandName(): string {
  return brand.name;
}

export function brandCssVariables(): string {
  const c = brand.colours;
  return [
    `--text:${c.text}`,
    `--text-muted:${c.textMuted}`,
    `--bg:${c.bg}`,
    `--surface:${c.surface}`,
    `--primary:${c.primary}`,
    `--primary-hover:${c.primaryHover}`,
    `--on-primary:${c.onPrimary}`,
    `--accent:${c.accent}`,
    `--success-subtle:${c.successSubtle}`,
    `--border:${c.border}`,
    `--border-control:${c.borderControl}`,
    `--focus:${c.focus}`,
    `--danger:${c.danger}`,
    `--danger-subtle:${c.dangerSubtle}`,
    `--warning:${c.warning}`,
    `--warning-subtle:${c.warningSubtle}`,
    `--info:${c.info}`,
    `--info-subtle:${c.infoSubtle}`,
    `--inverse:${c.inverse}`,
  ].join(";");
}

export function brandMarkSvg(): string {
  const primary = brand.colours.primary;
  const accent = brand.colours.accent;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" role="img" aria-label="${brand.name}">
  <rect width="64" height="64" rx="14" fill="${primary}"/>
  <circle cx="32" cy="32" r="14" fill="none" stroke="${accent}" stroke-width="4"/>
</svg>`;
}
