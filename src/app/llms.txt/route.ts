import { brand } from "@/config/brand";
import { checkoutEnabled } from "@/config/launch";

export const dynamic = "force-dynamic";

export function GET() {
  const open = checkoutEnabled();
  const status = open
    ? "Status: Checkout is open. Company registration is available at the R749 launch price for a named company."
    : "Status: Launching soon. Coming soon. Propler is not taking orders yet. Join the waitlist to hear when registration opens.";
  const priceLead = open
    ? "All prices below are provisional launch prices. Checkout is open. The named-company launch price is R749."
    : "All prices below are provisional launch prices. Propler is not taking orders yet. Join the waitlist to hear when registration opens. Checkout opens soon.";
  const registerLine = open
    ? "- [Register a company in South Africa](https://propler.co.za/register-a-company): Register a company in South Africa yourself through CIPC, or use Propler. See our provisional launch price of R749 for a named Pty Ltd. Checkout is open."
    : "- [Register a company in South Africa](https://propler.co.za/register-a-company): Register a company in South Africa yourself through CIPC, or use Propler. See our provisional launch price of R749 for a named Pty Ltd and join the waitlist.";
  const pricingLine = open
    ? "- [Pricing](https://propler.co.za/pricing): Provisional launch prices for registration, compliance, a .co.za domain and business email. Checkout is open."
    : "- [Pricing](https://propler.co.za/pricing): Provisional launch prices for registration, compliance, a .co.za domain and business email. Checkout opens soon.";

  const body = `# Propler

> Propler (https://propler.co.za/) is a private South African business setup platform, part of Propler (Pty) Ltd. It prepares and tracks company registrations and ongoing compliance, and offers .co.za domains and business email. It is separate from the Propler Consulting services of the same company.

${status}

## Names

- Propler is the business setup platform at https://propler.co.za/. It prepares company registration and compliance for customers.
- Propler Consulting is the consulting brand of Propler (Pty) Ltd. It is separate from the Propler platform.
- Probility is the subsidiary of Propler (Pty) Ltd.

**Key facts**

- Propler operates in South Africa. Propler Consulting is the separate consulting brand of Propler (Pty) Ltd, offering software engineering, cloud, DevOps, reliability and AI delivery.
- Propler is not affiliated with CIPC, BizPortal, SARS or National Treasury. Customers can complete official filings themselves and pay only the official fees.
- CIPC's BizPortal charges R125 to register a company without a name or R175 including a name: https://www.bizportal.gov.za/
- A new company must file beneficial ownership information with CIPC within 10 business days of incorporation.
- CIPC annual returns are due every year on the company's registration anniversary. For turnover under R1 million, the fee is R100 within 30 business days after the anniversary and R150 afterwards.
- Propler's initial registration service supports standard private companies with adult South African directors, individual shareholders and a standard memorandum of incorporation.

**Provisional launch prices**

${priceLead}

- Company registration: R749 once-off for a named standard (Pty) Ltd, including the R175 CIPC fee, the initial beneficial ownership filing for companies owned directly by individuals, and registration documents. Unnamed company: R699 once-off.
- Propler Base: R890/year. Includes the annual return, annual beneficial ownership filing and updates, deadline reminders, and one B-BBEE affidavit or eligible free CIPC B-BBEE certificate per year. Includes one on-time R100 CIPC annual return for turnover under R1 million; higher turnover bands and arrears cost extra.
- Propler Plus: R1,490/year. Includes everything in Base, plus one assisted customer-led CSD registration, SARS income tax number retrieval, one SARS registered representative or public officer update, and PAYE, UIF and SDL registration. VAT registration is quoted separately. Tax returns are excluded.
- .co.za domain: R179/year, registered in the customer's name.
- Business email: R179 per user/month, using Google Workspace or Microsoft 365.
- Deadline reminders for existing companies: R0.

## Services

${registerLine}
- [Business compliance for South African companies](https://propler.co.za/compliance): A business compliance checklist for South African companies, covering CIPC annual returns, beneficial ownership, SARS and employers. Compare Propler plans.
- [Business email with your own domain](https://propler.co.za/business-email): Set up business email on your own .co.za domain. Compare doing it yourself with Propler's provisional launch prices for domains and Google or Microsoft email.
- [Register a .co.za domain for your business](https://propler.co.za/co-za-domain): How to register a .co.za domain for your South African business through a registrar or BizPortal, what to check before renewing, and how to connect email.
${pricingLine}

## Guides

- [How to register a company in South Africa](https://propler.co.za/how-to-register-a-company): Learn how to register a Pty Ltd in South Africa through CIPC or BizPortal: what to prepare, choosing a name, fees, timing and the documents you receive.
- [CIPC annual returns: deadlines, fees and filing](https://propler.co.za/cipc-annual-returns): CIPC annual returns are due each year on your company's registration anniversary. See the official fees, late fees, documents and steps to file online.
- [After registering a company, what next?](https://propler.co.za/after-registering-a-company): A checklist of what to do after registering a company in South Africa: beneficial ownership, SARS, banking, CSD, B-BBEE, employers and business email.
- [CSD registration: how to register as a government supplier](https://propler.co.za/guides/csd-registration): How to complete CSD registration online in South Africa: information to prepare, the two registration stages, downloading your report and keeping it updated.
- [B-BBEE certificate and affidavit guide](https://propler.co.za/guides/b-bbee-affidavit): Find out whether your South African business needs a B-BBEE sworn affidavit, a free CIPC certificate or verification, and how to get and renew it.
- [CIPC beneficial ownership filing](https://propler.co.za/beneficial-ownership): Learn who counts as a beneficial owner, when South African companies must file with CIPC, what information to prepare and what happens if you miss a filing.
- [How much does it cost to register a company in South Africa?](https://propler.co.za/company-registration-cost): CIPC company registration costs R125 without a name or R175 with a name on BizPortal. Compare direct registration, Propler prices and yearly costs.
- [SARS income tax registration for a new company](https://propler.co.za/sars-company-registration): New South African companies are automatically registered with SARS for income tax. Learn how to find your company tax number and set up eFiling.
- [UIF and COIDA registration for employers](https://propler.co.za/uif-coida-registration): Hiring your first employees in South Africa? Learn how to register for UIF and with the Compensation Fund under COIDA, and how these relate to PAYE.
- [VAT registration in South Africa](https://propler.co.za/vat-registration): From 1 April 2026, VAT registration is compulsory in South Africa above R2.3 million in taxable supplies. Learn about voluntary registration and eFiling.

## Credit education

- [What is a good credit score in South Africa?](https://propler.co.za/credit-score/good-credit-score): Understand what a good credit score means in South Africa, see TransUnion's published score bands, and learn how to access your credit report for free. General information only, not credit, financial or legal advice.

## Company

- [Waitlist](https://propler.co.za/waitlist)
- [Contact](https://propler.co.za/contact)
- [Privacy notice](https://propler.co.za/privacy)
- [Terms and conditions](https://propler.co.za/terms)
- [Refund and cancellation policy](https://propler.co.za/refunds)
- [PAIA manual](https://propler.co.za/paia)
- [ECTA disclosures](https://propler.co.za/ecta)

## Contact

- ${brand.legalName}
- ${brand.address}
- Phone: ${brand.phone}
- WhatsApp: ${brand.whatsappUrl}
- Email: ${brand.supportEmail}
`;

  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
