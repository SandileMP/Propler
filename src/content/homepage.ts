import { brand } from "@/config/brand";
import { officialZar, pricing, shownZar } from "@/config/pricing";
import { rand } from "@/lib/format";

/**
 * Draft homepage copy pending Sandile's approval.
 * SEO title, meta and H1 stay with the existing SEO spec.
 * Prices come from config and are labelled launch pricing while pricesProvisional is true.
 */
export const homepage = {
  draft: true,
  seoTitle: `Business setup in South Africa: start and grow | ${brand.name}`,
  seoDescription: `Business setup in South Africa: register a company for ${rand(pricing.registration.totalZar)}, including the CIPC fee and first beneficial ownership filing, then run it, stay compliant and grow.`,
  hero: {
    headline: "Start your business. Run it, grow it and stay compliant.",
    subheadline: `One place to start and manage your South African business. ${brand.name} handles company registration, business email and compliance. The prep is automated and our team submits your filings after you approve them.`,
    positioning: "Company registration costs less than most private agents, with your first beneficial ownership filing included.",
    microcopy: pricing.pricesProvisional
      ? `The R${pricing.registration.totalZar.toLocaleString("en-ZA")} launch price includes the ${rand(pricing.registration.cipcNamedZar)} CIPC fee for a private company with a name and your initial beneficial ownership filing. All other services are optional.`
      : `The R${pricing.registration.totalZar.toLocaleString("en-ZA")} price includes the ${rand(pricing.registration.cipcNamedZar)} CIPC fee for a private company with a name and your initial beneficial ownership filing. All other services are optional.`,
    journey: "Start → Run and stay compliant → Grow",
  },
  start: {
    heading: "Start your business.",
    intro: `Start with ${brand.name} company registration.`,
    steps: [
      {
        title: "Enter your details.",
        body: "Add your proposed company names and the details of your directors, shareholders and beneficial owners. Each director completes their own identity check.",
      },
      {
        title: "Review and approve.",
        body: `Check your application, give your consent and authorise us to file, then pay ${shownZar(pricing.registration.totalZar)}.`,
      },
      {
        title: "We submit to CIPC.",
        body: "Our team submits your approved application to CIPC. Once your company is registered, we prepare and submit its initial beneficial ownership filing with your approval. You can follow the status of your order online.",
      },
      {
        title: "Get your company documents.",
        body: "Your registration documents and beneficial ownership confirmation are saved to your account.",
      },
    ],
    registrationTitle: `Company registration — ${shownZar(pricing.registration.totalZar)} once-off`,
    registrationBody: `Register a standard private company (Pty Ltd) with a name. It costs less than most private agents, with your first beneficial ownership filing included. Your price includes the CIPC registration and name reservation fees, your initial beneficial ownership filing for a company owned directly by individuals, and your registration documents, stored online.`,
  },
  run: {
    heading: "Run your business and stay compliant.",
    intro: "Get a business email address and choose the compliance plan that suits you. Both plans are open to new and existing companies.",
    baseTitle: `${pricing.tiers.base.name} — ${shownZar(pricing.tiers.base.annualZar)} per year`,
    baseBody: `${brand.name} Base covers your annual return, annual beneficial ownership filing and updates when ownership changes, deadline reminders, and one B-BBEE affidavit or eligible free CIPC B-BBEE certificate each year. It includes one on-time R100 CIPC annual return fee for companies with turnover under R1 million. Higher government fees and any existing arrears are charged separately.`,
    plusTitle: `${pricing.tiers.plus.name} — ${shownZar(pricing.tiers.plus.annualZar)} per year`,
    plusBody: `Everything in ${pricing.tiers.base.name}, plus help preparing your business for tenders and tax registrations. Plus includes one assisted Central Supplier Database (CSD) registration, retrieval of your SARS income tax number, one update of your SARS registered representative or public officer, and PAYE, UIF and SDL registration. VAT registration is quoted separately, and tax returns are not included.`,
    emailTitle: "Business email — optional add-on",
    emailBody: `Give your business an email address on its own .co.za domain, such as yourname@yourcompany.co.za. A .co.za domain costs ${shownZar(pricing.email.domainAnnualZar)} per year, and Google Workspace or Microsoft 365 email costs ${shownZar(pricing.email.perUserMonthlyZar)} per user per month. Your domain is registered in your name.`,
  },
  existing: {
    heading: "Already registered your company?",
    body: `You can use ${brand.name} even if you registered directly with CIPC, through a bank or through another agent. Choose ${pricing.tiers.base.name} for ${shownZar(pricing.tiers.base.annualZar)} a year or ${pricing.tiers.plus.name} for ${shownZar(pricing.tiers.plus.annualZar)} a year.`,
  },
  grow: {
    heading: "Grow your business.",
    intro: "Understand your credit. Prepare for tenders and new customers.",
    tenderHeading: "Prepare for tenders",
    tenderBody: `Read our free guides to the Central Supplier Database (CSD), B-BBEE documents and the company records buyers commonly ask for. ${pricing.tiers.plus.name} helps you register on CSD and with SARS. You can also register on CSD yourself for free. Each tender sets its own requirements, and registering a company does not guarantee a contract.`,
    creditHeading: "Understand your credit score",
    creditBody: "Read our free guide to credit scores in South Africa. Learn what a credit report shows, how to check your score for free with an established credit provider, and what to do if you find an error.",
    optInHeading: "Get free money and business guides by email",
    optInBody: "Receive practical tips on credit, starting a business and keeping a company compliant.",
    optInLabel: "Email address",
    optInCta: "Send me free guides",
    consent: `Yes, send me marketing emails from ${brand.name} about credit, business setup and compliance. I can unsubscribe at any time.`,
    disclosure: `${brand.name} provides general information, not credit or financial advice. We do not ask for your ID number or credit report to read these guides. If we earn a commission from a provider we link to, we will say so next to the link.`,
  },
  trust: {
    heading: "You stay in control.",
    points: [
      ["You approve every filing.", "We submit your application only after you have reviewed the details and authorised us to act for you."],
      ["You know what you are paying.", "Your checkout shows the CIPC fee and our service fee separately. Optional services are not added unless you choose them."],
      ["Your documents stay together.", "Find your registration documents and compliance records in your account."],
      ["We are transparent about the process.", "The prep is automated and our team submits your government filings under your authorisation."],
      ["You can choose your own bank.", "Take your company documents to the bank you prefer."],
    ],
    independence: `${brand.name} is a private business. It is not CIPC, SARS or a government service, and it is not affiliated with them. You can also register a company yourself on CIPC BizPortal for ${officialZar(pricing.registration.cipcUnnamedZar)} without a name or ${officialZar(pricing.registration.cipcNamedZar)} with a name.`,
  },
  waitlist: {
    heading: "Join the Propler waitlist.",
    body: "Leave your details and we'll let you know when Propler opens. Joining the waitlist is free and doesn't commit you to anything.",
  },
  faqHeading: "Questions and answers.",
  closing: {
    heading: `Start with ${brand.name}.`,
    body: `Register your company for ${shownZar(pricing.registration.totalZar)}, including the CIPC fee and your first beneficial ownership filing. Add business email and compliance when you need them.`,
  },
} as const;

export const homepageFaqs = [
  {
    q: `What does ${brand.name} help with?`,
    a: `${brand.name} helps you start your business by registering a company, run it with a domain and business email, and stay compliant with an annual plan. Our free credit and tender guides help you prepare to grow. Start with a new company or bring a company you already have.`,
  },
  {
    q: `How much does it cost to register a company with ${brand.name}?`,
    a: `A standard private company with a name costs ${shownZar(pricing.registration.totalZar)}, including the ${rand(pricing.registration.cipcNamedZar)} CIPC fee and your initial beneficial ownership filing. Annual compliance, a domain and business email are optional extras.`,
  },
  {
    q: "Can I register directly with CIPC for less?",
    a: `Yes. CIPC BizPortal charges ${rand(pricing.registration.cipcUnnamedZar)} for a company without a name and ${rand(pricing.registration.cipcNamedZar)} for a company with a name. With ${brand.name}, you pay for guided preparation, checks on your details, submission, your initial beneficial ownership filing and document storage.`,
  },
  {
    q: "How long does registration take?",
    a: "It depends on whether your application is complete and on CIPC's processing time. We will update you when your application is submitted and when CIPC registers your company. We cannot guarantee when CIPC will approve it.",
  },
  {
    q: "What do I need to get started?",
    a: "Have your proposed company names and the details of your directors and shareholders ready. Each director will need an ID document and proof of residential address. The standard service is for private companies with adult South African directors and individual shareholders, using a standard Memorandum of Incorporation (MOI).",
  },
  {
    q: "Is the whole process automated?",
    a: "The prep is automated and our team submits your government filings after you approve them.",
  },
  {
    q: "Do I need to register a company for a side hustle?",
    a: "Not always. You may be able to trade as a sole proprietor. A private company is a separate legal entity and comes with ongoing obligations, including annual returns and beneficial ownership filings. Consider your needs before choosing.",
  },
  {
    q: "Do I have to buy the compliance subscription?",
    a: `No. Registration includes your initial beneficial ownership filing, and ongoing compliance is optional. If you add compliance, ${pricing.tiers.base.name} costs ${shownZar(pricing.tiers.base.annualZar)} per year and ${pricing.tiers.plus.name} costs ${shownZar(pricing.tiers.plus.annualZar)} per year.`,
  },
  {
    q: "Which compliance plan includes CSD registration?",
    a: `${pricing.tiers.plus.name} includes one assisted CSD registration. You create and control your own CSD account and enter your bank details and login information directly on CSD. ${pricing.tiers.base.name} does not include CSD assistance. You can also register on CSD yourself for free.`,
  },
  {
    q: "Will I receive a B-BBEE affidavit automatically?",
    a: `No. Both ${pricing.tiers.base.name} and ${pricing.tiers.plus.name} include one B-BBEE document each year. Where your company is eligible, we help you use the free CIPC B-BBEE certificate. Otherwise, we prepare an affidavit, which you sign before a commissioner of oaths.`,
  },
  {
    q: "Does registration include VAT, PAYE or tax returns?",
    a: `No. CIPC registration automatically registers your company with SARS for income tax. ${pricing.tiers.plus.name} includes assistance with PAYE, UIF and SDL registration. VAT registration is quoted separately, and tax returns are not included.`,
  },
  {
    q: `Who operates ${brand.name}?`,
    a: `${brand.name} is operated by ${brand.legalName}, a South African private company.`,
  },
  {
    q: "Are you part of CIPC or SARS?",
    a: `No. ${brand.name} is a private service operated by ${brand.legalName}. It is not affiliated with CIPC, SARS or any other government body.`,
  },
];
