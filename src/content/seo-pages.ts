import { brand } from "@/config/brand";
import { emailPriceLabel, officialZar, pricing, shownZar } from "@/config/pricing";

export type SeoPage = {
  path: string;
  title: string;
  description: string;
  h1: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  hub?: string;
  hubLabel?: string;
  kind: "home" | "service" | "guide" | "utility";
  priceZar?: number;
  recurring?: "ANN" | "MON";
  opening: string;
  facts: [string, string][];
  sections: { heading: string; body: string }[];
  faqs: { q: string; a: string }[];
  sources: { label: string; href: string }[];
  related: { href: string; label: string }[];
  draft?: boolean;
};

const independence = `${brand.name} is a private service and is not affiliated with CIPC, BizPortal, SARS or National Treasury.`;
const filing = "The prep is automated and our team submits the filings after you approve them.";

function page(partial: SeoPage): SeoPage {
  return partial;
}

export const seoPages: SeoPage[] = [
  page({
    path: "/register-a-company",
    title: "Register a company in South Africa",
    description: `Register a private company in South Africa. Registration is ${shownZar(pricing.registration.totalZar)}, including the ${officialZar(pricing.registration.cipcNamedZar)} CIPC fee for a named company and the first beneficial ownership filing. Staff submit the filing.`,
    h1: "Register a company in South Africa",
    primaryKeyword: "register a company",
    secondaryKeywords: [`${brand.name.toLowerCase()} company registration`, "company registration", "cipc company registration", "register a company in south africa", "register a company online", "business registration south africa", "register a small business"],
    kind: "service",
    priceZar: pricing.registration.totalZar,
    opening: `To register a company in South Africa, you can file yourself on CIPC BizPortal or use a private service. BizPortal lists ${officialZar(pricing.registration.cipcNamedZar)} for a company with a name. ${brand.name} registration is ${shownZar(pricing.registration.totalZar)}, with the CIPC fee and service fee shown separately, and includes the first beneficial ownership filing. ${filing}`,
    facts: [
      ["Who needs it", "Founders starting a standard private company with South African directors"],
      ["Official cost", `${officialZar(pricing.registration.cipcUnnamedZar)} without a name; ${officialZar(pricing.registration.cipcNamedZar)} with a name`],
      ["Platform cost", `${shownZar(pricing.registration.totalZar)} registration, including the first beneficial ownership filing`],
      ["Timeline", "Depends on a complete application and on CIPC. No approval time is guaranteed."],
      ["Official source", "https://www.bizportal.gov.za/"],
    ],
    sections: [
      { heading: "What does the registration price include?", body: "A named standard private company, the CIPC registration and name reservation fees, the first beneficial ownership filing for a company owned directly by individuals, and the registration documents. The fee split and VAT treatment are still unconfirmed." },
      { heading: "Who submits the filing?", body: filing },
      { heading: "Can I register for less on my own?", body: `Yes. ${independence} BizPortal is the self-service route.` },
    ],
    faqs: [
      { q: "How much does it cost to register a company?", a: `BizPortal lists ${officialZar(pricing.registration.cipcNamedZar)} with a name. ${brand.name} registration is ${shownZar(pricing.registration.totalZar)}.` },
      { q: "Is the whole process automated?", a: "The prep is automated and our team submits your government filings after you approve them." },
      { q: "Are you part of CIPC?", a: independence },
    ],
    sources: [{ label: "CIPC BizPortal", href: "https://www.bizportal.gov.za/" }],
    related: [
      { href: "/how-to-register-a-company", label: "How to register a company in South Africa" },
      { href: "/company-registration-cost", label: "Company registration costs" },
      { href: "/after-registering-a-company", label: "What to do after registering a company" },
      { href: "/co-za-domain", label: "Register a .co.za domain for the company name" },
    ],
  }),
  page({
    path: "/how-to-register-a-company",
    title: "How to register a company in South Africa",
    description: "How to register a company in South Africa: BizPortal costs, what to prepare, and why CIPC timing is not guaranteed.",
    h1: "How to register a company in South Africa",
    primaryKeyword: "how to register a company in south africa",
    secondaryKeywords: ["how to register a pty ltd in south africa", "how long does it take to register a company", "bizportal company registration"],
    hub: "/register-a-company",
    hubLabel: "Register a company",
    kind: "guide",
    opening: `How to register a company in South Africa starts with a choice: file yourself on CIPC BizPortal, or ask a private service to prepare the application. BizPortal lists ${officialZar(pricing.registration.cipcUnnamedZar)} without a name and ${officialZar(pricing.registration.cipcNamedZar)} with a name. CIPC decides the outcome, and no service can guarantee the approval date.`,
    facts: [
      ["Who needs it", "Anyone preparing a first CIPC registration"],
      ["Official cost", `${officialZar(pricing.registration.cipcUnnamedZar)} without a name; ${officialZar(pricing.registration.cipcNamedZar)} with a name`],
      ["Platform cost", `${shownZar(pricing.registration.totalZar)} registration`],
      ["Timeline", "Depends on CIPC"],
      ["Official source", "https://www.bizportal.gov.za/"],
    ],
    sections: [
      { heading: "What should I prepare?", body: "Have proposed names and each director's details ready. [DRAFT: confirm the exact document list against the filing route.]" },
      { heading: "How long does it take to register a company?", body: "It depends on whether the application is complete and on CIPC processing. We cannot guarantee when CIPC will approve it." },
    ],
    faqs: [
      { q: "Can I register a Pty Ltd myself?", a: "Yes. BizPortal is the official self-service route." },
      { q: "Does a private service replace CIPC?", a: independence },
      { q: "Is approval guaranteed the same day?", a: "No. Do not rely on a guaranteed same-day registration." },
    ],
    sources: [{ label: "CIPC BizPortal", href: "https://www.bizportal.gov.za/" }],
    related: [
      { href: "/register-a-company", label: "Register a company in South Africa" },
      { href: "/company-registration-cost", label: "Company registration costs" },
      { href: "/after-registering-a-company", label: "Steps after registering a company" },
      { href: "/co-za-domain", label: "Choose a .co.za domain after the company name" },
    ],
    draft: true,
  }),
  page({
    path: "/cipc-annual-returns",
    title: "CIPC annual returns for companies",
    description: "CIPC annual returns: what the filing is, why the deadline must be confirmed, and how reminders differ from a submitted return.",
    h1: "CIPC annual returns",
    primaryKeyword: "cipc annual returns",
    secondaryKeywords: ["cipc annual returns submission", "cipc annual returns deadline", "cipc annual returns and beneficial ownership"],
    hub: "/compliance",
    hubLabel: "Business compliance",
    kind: "guide",
    opening: "CIPC annual returns are a recurring filing for a registered company. A reminder is not the filing itself. The current deadline rule and fee should be confirmed on CIPC before you rely on a date. Staff submit the return after the company approves it.",
    facts: [
      ["Who needs it", "Registered companies that must file an annual return"],
      ["Official cost", "[DRAFT: confirm the current CIPC annual return fee]"],
      ["Platform cost", `${pricing.tiers.base.name} ${shownZar(pricing.tiers.base.annualZar, "/year")}; ${pricing.tiers.plus.name} ${shownZar(pricing.tiers.plus.annualZar, "/year")}`],
      ["Deadline", "[DRAFT: confirm the current annual return deadline rule]"],
      ["Official source", "https://www.cipc.co.za/"],
    ],
    sections: [
      { heading: "When is the CIPC annual returns deadline?", body: "[DRAFT: do not publish a deadline until the current CIPC rule is confirmed.]" },
      { heading: "How do annual returns relate to beneficial ownership?", body: "Both are recurring company filings. Read the beneficial ownership guide for that filing." },
    ],
    faqs: [
      { q: "Is a reminder the same as filing?", a: "No. The return still has to be submitted." },
      { q: "Who submits the return?", a: filing },
      { q: "Are you CIPC?", a: independence },
    ],
    sources: [{ label: "CIPC", href: "https://www.cipc.co.za/" }],
    related: [
      { href: "/beneficial-ownership", label: "Beneficial ownership on CIPC" },
      { href: "/compliance", label: "Business compliance in South Africa" },
    ],
    draft: true,
  }),
  page({
    path: "/compliance",
    title: "Business compliance in South Africa",
    description: `Business compliance in South Africa: ${pricing.tiers.base.name} ${shownZar(pricing.tiers.base.annualZar, "/year")} and ${pricing.tiers.plus.name} ${shownZar(pricing.tiers.plus.annualZar, "/year")}.`,
    h1: "Business compliance in South Africa",
    primaryKeyword: "business compliance south africa",
    secondaryKeywords: ["business compliance checklist south africa", "company compliance south africa"],
    kind: "service",
    priceZar: pricing.tiers.base.annualZar,
    recurring: "ANN",
    opening: `Business compliance in South Africa continues after CIPC registers a company. ${pricing.tiers.base.name} is ${shownZar(pricing.tiers.base.annualZar, " a year")} and covers annual returns, beneficial ownership updates, reminders and one B-BBEE affidavit. ${pricing.tiers.plus.name} is ${shownZar(pricing.tiers.plus.annualZar, " a year")} and adds assisted CSD and SARS registrations.`,
    facts: [
      ["Who needs it", "Existing companies and newly registered companies"],
      ["Official cost", "Depends on the filing. Confirm current CIPC fees."],
      ["Platform cost", `${shownZar(pricing.tiers.base.annualZar, "/year")} Base; ${shownZar(pricing.tiers.plus.annualZar, "/year")} Plus`],
      ["Timeline", "Deadlines depend on the company and the filing"],
      ["Official source", "https://www.cipc.co.za/"],
    ],
    sections: [
      { heading: "What does each tier include?", body: `${pricing.tiers.base.summary} ${pricing.tiers.plus.summary}` },
      { heading: "Who files?", body: filing },
    ],
    faqs: [
      { q: "Do I have to buy compliance with registration?", a: "No. Registration and compliance are separate." },
      { q: "Does a reminder complete the filing?", a: "No." },
      { q: "Are you a government service?", a: independence },
    ],
    sources: [{ label: "CIPC", href: "https://www.cipc.co.za/" }],
    related: [
      { href: "/cipc-annual-returns", label: "CIPC annual returns" },
      { href: "/beneficial-ownership", label: "Beneficial ownership filing" },
    ],
    draft: true,
  }),
  page({
    path: "/after-registering-a-company",
    title: "After registering a company: what next",
    description: "After registering a company, keep the certificate and tax number, then plan CSD, B-BBEE, banking and later filings. Draft checklist.",
    h1: "After registering a company: what next",
    primaryKeyword: "after registering a company what next",
    secondaryKeywords: ["what to do after registering a company in south africa", "steps after registering a company"],
    kind: "guide",
    opening: "After registering a company, the next steps are to store the registration documents, confirm the SARS income tax number, and decide whether you need CSD, B-BBEE documents or a business bank account. Registering a company does not by itself complete those later steps.",
    facts: [
      ["Who needs it", "Directors of a newly registered company"],
      ["Official cost", "Depends on the later step"],
      ["Platform cost", "Registration and later services are priced separately"],
      ["Timeline", "Varies by step"],
      ["Official source", "https://www.bizportal.gov.za/"],
    ],
    sections: [
      { heading: "What should I store first?", body: "Keep the registration certificate and the SARS income tax number with the company records. [DRAFT: confirm the standard document pack.]" },
      { heading: "Which later steps are optional?", body: "CSD matters if you will supply an organ of state. You can choose your own bank." },
    ],
    faqs: [
      { q: "Does registration include a bank account?", a: "No. You can take the company documents to the bank you prefer." },
      { q: "Is CSD registration free?", a: "Yes, when the supplier registers directly on CSD." },
      { q: "Are you SARS?", a: independence },
    ],
    sources: [{ label: "CIPC BizPortal", href: "https://www.bizportal.gov.za/" }],
    related: [
      { href: "/guides/csd-registration", label: "CSD registration" },
      { href: "/sars-company-registration", label: "SARS income tax for companies" },
      { href: "/compliance", label: "Ongoing business compliance" },
    ],
    draft: true,
  }),
  page({
    path: "/guides/csd-registration",
    title: "CSD registration for suppliers",
    description: "CSD registration is free when a supplier registers directly. Learn what the Central Supplier Database is for and what it does not guarantee.",
    h1: "CSD registration",
    primaryKeyword: "csd registration",
    secondaryKeywords: ["csd registration online", "csd registration requirements", "how to register on csd", "csd report download"],
    hub: "/after-registering-a-company",
    hubLabel: "After registering a company",
    kind: "guide",
    opening: `CSD registration puts a supplier on the Central Supplier Database used for public-sector procurement. You can register on CSD yourself for free. ${pricing.tiers.plus.name} includes assisted CSD registration. ${pricing.tiers.base.name} customers stay in control of their own CSD registration. Each tender sets its own requirements, and a CSD record does not guarantee a contract. This site never asks for a CSD password or OTP.`,
    facts: [
      ["Who needs it", "Suppliers that want to do business with organs of state"],
      ["Official cost", "Free when the supplier registers directly"],
      ["Platform cost", `Included in ${pricing.tiers.plus.name}. ${pricing.tiers.base.name} customers register on CSD themselves.`],
      ["Timeline", "Depends on the supplier completing CSD"],
      ["Official source", "https://www.csd.gov.za/"],
    ],
    sections: [
      { heading: "How do I register on CSD?", body: "Use the official CSD service and keep your own login. [DRAFT: confirm the current requirement list on csd.gov.za before publishing a step list.]" },
      { heading: "Do I also need a B-BBEE certificate?", body: "Some buyers ask for B-BBEE documents. See the B-BBEE certificate guide." },
    ],
    faqs: [
      { q: "Is CSD registration free?", a: "Yes, if you register directly." },
      { q: "Does CSD registration win a tender?", a: "No." },
      { q: "Are you National Treasury?", a: independence },
    ],
    sources: [{ label: "Central Supplier Database", href: "https://www.csd.gov.za/" }],
    related: [
      { href: "/guides/b-bbee-affidavit", label: "B-BBEE certificates and affidavits" },
      { href: "/after-registering-a-company", label: "After registering a company" },
    ],
    draft: true,
  }),
  page({
    path: "/guides/b-bbee-affidavit",
    title: "B-BBEE certificate and affidavit",
    description: "How a B-BBEE certificate or affidavit works for a small company, including the free CIPC route for eligible micro enterprises.",
    h1: "B-BBEE certificate and affidavit",
    primaryKeyword: "bee certificate",
    secondaryKeywords: ["bbbee affidavit", "bee affidavit", "bee sworn affidavit", "bee certificate cipc", "b-bbee certificate"],
    hub: "/after-registering-a-company",
    hubLabel: "After registering a company",
    kind: "guide",
    opening: "A B-BBEE certificate or affidavit is a document some customers and organs of state ask to see. Eligible exempt micro enterprises can get a B-BBEE certificate from CIPC BizPortal at no cost. An affidavit still needs to be signed and commissioned where that route is used.",
    facts: [
      ["Who needs it", "Companies whose customers or tenders ask for B-BBEE evidence"],
      ["Official cost", "Free CIPC certificate for eligible micro enterprises"],
      ["Platform cost", "Preparation, if offered, is separate from a commissioned affidavit"],
      ["Timeline", "Depends on the route used"],
      ["Official source", "https://www.bizportal.gov.za/"],
    ],
    sections: [
      { heading: "Will I receive an affidavit automatically?", body: "No. A prepared draft is not a commissioned affidavit." },
      { heading: "Where does CSD fit?", body: "CSD registration is a separate step. See the CSD registration guide." },
    ],
    faqs: [
      { q: "Is a B-BBEE certificate always free?", a: "BizPortal offers a free certificate for eligible micro enterprises. Check eligibility on the official service." },
      { q: "Does preparation replace commissioning?", a: "No." },
      { q: "Are you CIPC?", a: independence },
    ],
    sources: [
      { label: "CIPC BizPortal", href: "https://www.bizportal.gov.za/" },
      { label: "B-BBEE Commission FAQ", href: "https://www.bbbeecommission.co.za/frequently-asked-questions/how-can-a-measured-entity-obtain-a-b-bbee-certificate/" },
    ],
    related: [
      { href: "/guides/csd-registration", label: "CSD registration requirements" },
      { href: "/after-registering-a-company", label: "Steps after company registration" },
    ],
  }),
  page({
    path: "/beneficial-ownership",
    title: "Beneficial ownership filing on CIPC",
    description: "Beneficial ownership on CIPC: what the filing is for, and why the current timing and fee must be confirmed before you rely on them.",
    h1: "Beneficial ownership filing on CIPC",
    primaryKeyword: "beneficial ownership cipc",
    secondaryKeywords: ["beneficial ownership filing", "what is beneficial ownership", "how to file beneficial ownership on cipc"],
    hub: "/compliance",
    hubLabel: "Business compliance",
    kind: "guide",
    opening: "Beneficial ownership on CIPC is the record of the natural persons who ultimately own or control a company. The filing is separate from the annual return, although the two are often planned together. Confirm the current CIPC rule before relying on a date or a fee.",
    facts: [
      ["Who needs it", "Companies that must keep beneficial ownership information with CIPC"],
      ["Official cost", "[DRAFT: confirm whether a CIPC fee applies]"],
      ["Platform cost", "The first beneficial ownership filing is included in registration. Later updates are part of Base and Plus."],
      ["Deadline", "[DRAFT: confirm the current filing trigger]"],
      ["Official source", "https://www.cipc.co.za/"],
    ],
    sections: [
      { heading: "What is beneficial ownership?", body: "It identifies the natural persons who ultimately own or control the company. [DRAFT: confirm the current CIPC definition used on the filing form.]" },
      { heading: "How does it relate to annual returns?", body: "Plan both filings. See the annual returns guide." },
    ],
    faqs: [
      { q: "Is beneficial ownership the same as an annual return?", a: "No." },
      { q: "Who submits the filing?", a: filing },
      { q: "Are you CIPC?", a: independence },
    ],
    sources: [{ label: "CIPC", href: "https://www.cipc.co.za/?page_id=16055" }],
    related: [
      { href: "/cipc-annual-returns", label: "CIPC annual returns and beneficial ownership" },
      { href: "/compliance", label: "Company compliance checklist" },
    ],
    draft: true,
  }),
  page({
    path: "/company-registration-cost",
    title: "How much does company registration cost?",
    description: `How much it costs to register a company: BizPortal fees of ${officialZar(pricing.registration.cipcUnnamedZar)} or ${officialZar(pricing.registration.cipcNamedZar)}, and ${brand.name} registration at ${shownZar(pricing.registration.totalZar)} with fees shown separately.`,
    h1: "How much does it cost to register a company?",
    primaryKeyword: "how much does it cost to register a company",
    secondaryKeywords: ["cipc company registration fee", "company registration price", "company registration fee"],
    hub: "/register-a-company",
    hubLabel: "Register a company",
    kind: "guide",
    priceZar: pricing.registration.totalZar,
    opening: `How much does it cost to register a company in South Africa? CIPC BizPortal lists ${officialZar(pricing.registration.cipcUnnamedZar)} without a name and ${officialZar(pricing.registration.cipcNamedZar)} with a name. ${brand.name} registration is ${shownZar(pricing.registration.totalZar)} and includes the first beneficial ownership filing. The split between the CIPC fee and the service fee, and the VAT treatment, are still unconfirmed.`,
    facts: [
      ["Who needs it", "Founders comparing self-service and assisted registration"],
      ["Official cost", `${officialZar(pricing.registration.cipcUnnamedZar)} or ${officialZar(pricing.registration.cipcNamedZar)} on BizPortal`],
      ["Platform cost", shownZar(pricing.registration.totalZar)],
      ["Timeline", "Not a cost item; CIPC timing varies"],
      ["Official source", "https://www.bizportal.gov.za/"],
    ],
    sections: [
      { heading: "What is the CIPC company registration fee?", body: `BizPortal lists ${officialZar(pricing.registration.cipcUnnamedZar)} without a name and ${officialZar(pricing.registration.cipcNamedZar)} with a name.` },
      { heading: "Why show two fees?", body: "Checkout should show the government fee and the service fee as separate lines. The exact split is still a placeholder until confirmed." },
    ],
    faqs: [
      { q: `Is ${shownZar(pricing.registration.totalZar)} the CIPC fee?`, a: `No. ${officialZar(pricing.registration.cipcNamedZar)} is the BizPortal fee for a named company. ${shownZar(pricing.registration.totalZar)} is the ${brand.name} registration total.` },
      { q: "Can I register for free?", a: "No. Self-service on BizPortal still charges the CIPC fee." },
      { q: "Are prices final?", a: pricing.pricesProvisional ? "No. Displayed prices are provisional and indicative until they are confirmed." : "Yes. The prices on this page are the current catalogue prices." },
    ],
    sources: [{ label: "CIPC BizPortal", href: "https://www.bizportal.gov.za/" }],
    related: [
      { href: "/how-to-register-a-company", label: "How to register a company in South Africa" },
      { href: "/pricing", label: "Company registration packages" },
    ],
  }),
  page({
    path: "/sars-company-registration",
    title: "SARS income tax after company registration",
    description: "Company registration with SARS: income tax registration follows CIPC registration. VAT, PAYE and tax returns are separate.",
    h1: "SARS income tax after company registration",
    primaryKeyword: "company registration sars",
    secondaryKeywords: ["company tax number", "sars income tax registration for companies"],
    hub: "/after-registering-a-company",
    hubLabel: "After registering a company",
    kind: "guide",
    opening: "Company registration with SARS for income tax follows automatically when CIPC registers the company. That is not the same as VAT registration, PAYE registration or filing a tax return. Keep the company tax number with the registration documents.",
    facts: [
      ["Who needs it", "Newly registered companies"],
      ["Official cost", "Income tax registration follows CIPC registration"],
      ["Platform cost", `If the CIPC documents contain the income tax number, it is delivered with registration. Assisted SARS work is on ${pricing.tiers.plus.name}.`],
      ["Timeline", "Follows CIPC registration"],
      ["Official source", "https://www.sars.gov.za/"],
    ],
    sections: [
      { heading: "Do I get a company tax number automatically?", body: "The pricing plan says income tax registration follows automatically from CIPC registration. Confirm the number is on the company record." },
      { heading: "Does this include VAT or PAYE?", body: "No. Those are separate registrations." },
    ],
    faqs: [
      { q: "Is the platform SARS?", a: independence },
      { q: "Are tax returns included?", a: "No." },
      { q: "Who can give tax advice?", a: "Use a registered tax practitioner for tax advice or returns." },
    ],
    sources: [{ label: "SARS", href: "https://www.sars.gov.za/" }],
    related: [
      { href: "/vat-registration", label: "VAT registration" },
      { href: "/after-registering-a-company", label: "What to do after registering a company" },
    ],
  }),
  page({
    path: "/business-email",
    title: "Business email on your own domain",
    description: `Business email on a .co.za domain. ${emailPriceLabel()}.`,
    h1: "Business email on your own domain",
    primaryKeyword: "business email",
    secondaryKeywords: ["business email address", "domain email", "domain and email", "email hosting south africa", "custom domain email"],
    kind: "service",
    opening: `A business email address uses your own domain, such as yourname@yourcompany.co.za, instead of a free personal mailbox. The domain should be registered in the customer's name. The domain is ${shownZar(pricing.email.domainAnnualZar, " per year")} and email is ${shownZar(pricing.email.perUserMonthlyZar, " per user per month")}.`,
    facts: [
      ["Who needs it", "Companies that want email on their own domain"],
      ["Official cost", "Domain fees depend on the registrar"],
      ["Platform cost", emailPriceLabel()],
      ["Timeline", "Depends on domain and mailbox setup"],
      ["Official source", "Registrar terms, to be confirmed"],
    ],
    sections: [
      { heading: "What is included?", body: "The plan describes domain setup, a mailbox and email records such as SPF, DKIM and DMARC. The customer remains the domain registrant and can transfer the domain." },
      { heading: "What does it cost?", body: emailPriceLabel() },
    ],
    faqs: [
      { q: "How much is business email?", a: `${shownZar(pricing.email.perUserMonthlyZar, " per user per month")}, plus ${shownZar(pricing.email.domainAnnualZar, " per year")} for the domain.` },
      { q: "Who owns the domain?", a: "The customer remains the registrant." },
      { q: "Is this a government service?", a: independence },
    ],
    sources: [{ label: "BizPortal domain note", href: "https://www.bizportal.gov.za/" }],
    related: [
      { href: "/co-za-domain", label: ".co.za domain registration" },
      { href: "/register-a-company", label: "Register a company" },
    ],
  }),
  page({
    path: "/uif-coida-registration",
    title: "UIF and COIDA registration for employers",
    description: "UIF registration for employers and COIDA: what these employer registrations are, and why they are separate from company registration.",
    h1: "UIF and COIDA registration for employers",
    primaryKeyword: "uif registration for employers",
    secondaryKeywords: ["uif registration", "coida registration", "coida"],
    hub: "/after-registering-a-company",
    hubLabel: "After registering a company",
    kind: "guide",
    opening: "UIF registration for employers applies when a company employs people and must contribute to the Unemployment Insurance Fund. COIDA is the compensation registration for workplace injuries. Neither step is completed just because CIPC has registered the company.",
    facts: [
      ["Who needs it", "Employers, once they have employees"],
      ["Official cost", "[DRAFT: confirm current official fees]"],
      ["Platform cost", `Not part of the ${shownZar(pricing.registration.totalZar)} registration`],
      ["Timeline", "[DRAFT: confirm current timelines]"],
      ["Official source", "https://www.labour.gov.za/"],
    ],
    sections: [
      { heading: "When does UIF registration apply?", body: "It applies to employers. A company with no employees may not need it yet. [DRAFT: confirm the current threshold and process.]" },
      { heading: "What is COIDA?", body: "COIDA is the Compensation for Occupational Injuries and Diseases registration for employers. [DRAFT: confirm the current registration route.]" },
    ],
    faqs: [
      { q: "Does company registration include UIF?", a: "No." },
      { q: "Are you the Department of Employment and Labour?", a: independence },
      { q: "Should I register before I hire?", a: "[DRAFT: confirm the current employer timing rule.]" },
    ],
    sources: [{ label: "Department of Employment and Labour", href: "https://www.labour.gov.za/" }],
    related: [
      { href: "/sars-company-registration", label: "SARS company registration" },
      { href: "/after-registering-a-company", label: "After registering a company" },
    ],
    draft: true,
  }),
  page({
    path: "/vat-registration",
    title: "VAT registration for a company",
    description: "VAT registration with SARS is separate from company registration. Compulsory registration depends on taxable supplies. Draft guide.",
    h1: "VAT registration for a company",
    primaryKeyword: "vat registration",
    secondaryKeywords: ["vat registration sars", "register company for vat", "voluntary vat registration sars"],
    hub: "/after-registering-a-company",
    hubLabel: "After registering a company",
    kind: "guide",
    opening: "VAT registration is a SARS registration and is separate from registering a company with CIPC. Compulsory VAT registration depends on taxable supplies. The pricing plan notes a compulsory threshold of R2.3 million from 1 April 2026. Confirm the current threshold on SARS before you rely on it.",
    facts: [
      ["Who needs it", "Companies that meet the VAT registration rules"],
      ["Official cost", "[DRAFT: confirm whether SARS charges a VAT registration fee]"],
      ["Platform cost", `Not included in the ${shownZar(pricing.registration.totalZar)} registration. VAT registration is quoted separately from Plus.`],
      ["Timeline", "Depends on SARS"],
      ["Official source", "https://www.sars.gov.za/faq/what-is-the-new-threshold-for-vat-registration/"],
    ],
    sections: [
      { heading: "When is VAT registration compulsory?", body: "The pricing plan cites a R2.3 million taxable-supply threshold from 1 April 2026. Confirm the current SARS figure." },
      { heading: "Can a company register voluntarily?", body: "[DRAFT: confirm the current voluntary VAT rules on SARS.]" },
    ],
    faqs: [
      { q: "Does CIPC registration register the company for VAT?", a: "No." },
      { q: "Are tax returns included?", a: "No." },
      { q: "Are you SARS?", a: independence },
    ],
    sources: [{ label: "SARS VAT threshold FAQ", href: "https://www.sars.gov.za/faq/what-is-the-new-threshold-for-vat-registration/" }],
    related: [
      { href: "/sars-company-registration", label: "SARS income tax for new companies" },
      { href: "/after-registering-a-company", label: "What to do after registering a company" },
    ],
    draft: true,
  }),
  page({
    path: "/co-za-domain",
    title: ".co.za domain registration",
    description: `A .co.za domain for a South African business, registered in the customer's name. ${shownZar(pricing.email.domainAnnualZar, " per year")}.`,
    h1: ".co.za domain registration",
    primaryKeyword: "co za domain",
    secondaryKeywords: ["domain registration south africa", "co za domain registration"],
    hub: "/business-email",
    hubLabel: "Business email",
    kind: "guide",
    opening: `A .co.za domain is the South African domain many companies use for a website and business email. The customer should remain the registrant and be able to transfer the domain. The domain is ${shownZar(pricing.email.domainAnnualZar, " per year")}.`,
    facts: [
      ["Who needs it", "Businesses that want a .co.za name for email or a website"],
      ["Official cost", "Depends on the registrar"],
      ["Platform cost", emailPriceLabel()],
      ["Timeline", "Depends on availability and the registrar"],
      ["Official source", "Registrar and ZADNA rules, to be confirmed"],
    ],
    sections: [
      { heading: "Should the company name match the domain?", body: "A matching name is useful, but CIPC name approval and domain availability are separate checks." },
      { heading: "Who owns the domain?", body: "The customer remains the registrant." },
    ],
    faqs: [
      { q: "How much is a .co.za domain?", a: `${shownZar(pricing.email.domainAnnualZar, " per year")}. Registrar prices differ.` },
      { q: "Can I transfer the domain later?", a: "Yes. The customer remains the registrant." },
      { q: "Is a domain the same as a company name?", a: "No." },
    ],
    sources: [{ label: "CIPC BizPortal", href: "https://www.bizportal.gov.za/" }],
    related: [
      { href: "/business-email", label: "Business email setup" },
      { href: "/register-a-company", label: "Register a company" },
    ],
    draft: true,
  }),
  page({
    path: "/credit-score/good-credit-score",
    title: "What is a good credit score in South Africa?",
    description: "What a good credit score in South Africa means, without unpublished score bands. General information only. You do not need an ID number to read this guide.",
    h1: "What is a good credit score in South Africa?",
    primaryKeyword: "what is a good credit score in south africa",
    secondaryKeywords: ["what is a good credit score", "credit score rating south africa"],
    hub: undefined,
    hubLabel: "Credit score",
    kind: "guide",
    opening: "What is a good credit score in South Africa depends on the provider and the product. This guide does not publish score bands, averages or bureau cut-offs, because those figures are not confirmed here. You can read it without giving an ID number or a credit report.",
    facts: [
      ["Who needs it", "People who want general information before a credit application"],
      ["Official cost", "Some providers offer a free check on their own sites"],
      ["Platform cost", "Free guide. No credit check is offered."],
      ["Timeline", "Not applicable"],
      ["Official source", "Provider sites, to be confirmed before any band is published"],
    ],
    sections: [
      { heading: "Why are score bands not listed?", body: "[DRAFT: add confirmed score-range information only after a source is checked. Do not invent statistics or bureau claims.]" },
      { heading: "Is this credit advice?", body: "No. This is general information, not credit or financial advice." },
      { heading: "Can I see my credit bureau file?", body: "Consumers may inspect their credit bureau file free once every twelve months under section 72 of the National Credit Act. This site does not run that check." },
    ],
    faqs: [
      { q: "Do you need my ID number?", a: "No." },
      { q: "Can you check my score here?", a: "No. A credit check needs a registered bureau or partner and separate consent." },
      { q: "Does a higher score guarantee a loan?", a: "No." },
    ],
    sources: [{ label: "National Credit Regulator", href: "https://www.ncr.org.za/" }],
    related: [
      { href: "/after-registering-a-company", label: "After registering a company" },
    ],
    draft: true,
  }),
];

export const launchPaths = [
  "/register-a-company",
  "/how-to-register-a-company",
  "/cipc-annual-returns",
  "/compliance",
  "/after-registering-a-company",
  "/guides/csd-registration",
  "/guides/b-bbee-affidavit",
  "/beneficial-ownership",
  "/company-registration-cost",
  "/sars-company-registration",
  "/business-email",
  "/uif-coida-registration",
  "/vat-registration",
  "/co-za-domain",
  "/credit-score/good-credit-score",
];

export function seoPage(path: string): SeoPage | undefined {
  return seoPages.find((item) => item.path === path);
}

export function childPages(hub: string): SeoPage[] {
  return seoPages.filter((item) => item.hub === hub);
}

export const keywordMap = [
  {
    url: "/",
    primary: `${brand.name.toLowerCase()} south africa`,
    secondary: [brand.name.toLowerCase(), brand.domain, "business setup south africa", "start a business in south africa"],
  },
  ...seoPages.map((item) => ({
    url: item.path,
    primary: item.primaryKeyword,
    secondary: item.secondaryKeywords,
  })),
];
