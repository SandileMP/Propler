/**
 * Brand, legal identity and visual tokens.
 * Change this file to rename the product, swap the domain, logo or colours.
 * Domain stays propler.co.za. SITE_ORIGIN overrides the canonical origin.
 * Public pages read address, phone, WhatsApp and the support email from this file.
 * Do not hard-code those values in templates. The support mailbox is not live until
 * the inbound mail route is approved and applied.
 */
export const brand = {
  name: "Propler",
  domain: "propler.co.za",
  logoPath: "/logo.svg",
  iconPath: "/icon.svg",
  legalName: "Propler (Pty) Ltd",
  registrationNumber: "2017/182674/07",
  vatNumber: "4930308939",
  address: "733B Christiaan Street, Pretoria East, 0081, South Africa",
  streetAddress: "733B Christiaan Street",
  addressLocality: "Pretoria East",
  postalCode: "0081",
  addressCountry: "ZA",
  supportEmail: "support@propler.co.za",
  phone: "+27 65 815 2376",
  phoneE164: "+27658152376",
  informationOfficer: "Sandile Phensulo",
  informationOfficerRole: "head of the business",
  /**
   * WhatsApp link. Use a generic prefilled message and never put
   * ID numbers or other personal data in the chat text.
   */
  whatsappUrl: "https://wa.me/27658152376?text=Hello%2C%20I%20have%20a%20question.",
  whatsappLabel: "WhatsApp +27 65 815 2376",
  supportHours: "",
  /**
   * PLACEHOLDER. Do not publish CIPC accreditation, agent status or any
   * partnership until Sandile confirms it with evidence.
   */
  accreditationClaim: null as string | null,
  accreditationPlaceholder:
    "[PLACEHOLDER: Sandile must confirm any CIPC filing authority, accreditation or partnership before this is published. Until then this site is an independent private service and is not CIPC, SARS, CSD or any government website.]",
  tagline: "Start, run and grow a South African business.",
  colours: {
    text: "#111111",
    textMuted: "#6F6F6B",
    bg: "#F4F3F1",
    surface: "#F4F3F1",
    primary: "#375AF6",
    primaryHover: "#2C48D4",
    onPrimary: "#FFFFFF",
    accent: "#375AF6",
    successSubtle: "#E7E6E2",
    border: "#D9D8D3",
    borderControl: "#6F6F6B",
    focus: "#375AF6",
    danger: "#b42318",
    dangerSubtle: "#fdecec",
    warning: "#854d0e",
    warningSubtle: "#fef3c7",
    info: "#375AF6",
    infoSubtle: "#E7E6E2",
    inverse: "#111111",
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
    `--hairline:#E7E6E2`,
  ].join(";");
}
