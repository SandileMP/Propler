import { brand } from "@/config/brand";
import { officialZar, pricing } from "@/config/pricing";
import { rand } from "@/lib/format";

/**
 * Waitlist launch homepage copy.
 * SEO title, meta and H1 stay with the existing SEO spec.
 * Prices come from config and are labelled launch pricing.
 */
export const homepage = {
  draft: true,
  seoTitle: `Business setup in South Africa: start and grow | ${brand.name}`,
  seoDescription: `Business setup in South Africa: register a company for ${rand(pricing.registration.totalZar)}, including the CIPC fee and first beneficial ownership filing, then run it, stay compliant and grow.`,
  hero: {
    headline: "Start your business. Run it, grow it and stay compliant.",
    subheadline: `${brand.name} is launching soon to help you start and manage your South African business, with company registration, business email and compliance in one place. The prep is automated and our team submits your filings after you approve them.`,
    positioning: "At launch, company registration will cost less than most private agents, with your first beneficial ownership filing included.",
    microcopy: `Launch pricing: ${rand(pricing.registration.totalZar)} for company registration, including the ${rand(pricing.registration.cipcNamedZar)} CIPC fee for a private company with a name and your initial beneficial ownership filing. All other services are optional. Checkout opens soon.`,
    journey: "Start → Run and stay compliant → Grow",
  },
  start: {
    heading: "Start your business.",
    intro: `This is how ${brand.name} company registration will work when the service opens.`,
    steps: [
      {
        title: "Enter your details.",
        body: "You will add your proposed company names and the details of your directors, shareholders and beneficial owners. Each director will complete their own identity check.",
      },
      {
        title: "Review and approve.",
        body: `You will check your application, give your consent and authorise us to file before paying the ${rand(pricing.registration.totalZar)} launch price.`,
      },
      {
        title: "We submit to CIPC.",
        body: "Our team will submit your approved application to CIPC. Once your company is registered, we will prepare and submit its initial beneficial ownership filing with your approval. You will be able to follow the status of your order online.",
      },
      {
        title: "Get your company documents.",
        body: "Your registration documents and beneficial ownership confirmation will be saved to your account.",
      },
    ],
    registrationTitle: `Company registration — launch pricing ${rand(pricing.registration.totalZar)} once-off`,
    registrationBody: "Registration of a standard private company (Pty Ltd) with a name will cost less than most private agents, with your first beneficial ownership filing included. The launch price includes the CIPC registration and name reservation fees, your initial beneficial ownership filing for a company owned directly by individuals, and your registration documents, stored online. Checkout opens soon.",
  },
  run: {
    heading: "Run your business and stay compliant.",
    intro: `When ${brand.name} opens, you will be able to get a business email address and choose a compliance plan. Both plans will be available to new and existing companies. The prices below are launch pricing. Checkout opens soon.`,
    baseTitle: `${pricing.tiers.base.name} — launch pricing ${rand(pricing.tiers.base.annualZar)} per year`,
    baseBody: "Keep your annual company admin on track. Propler Base covers your annual return, annual beneficial ownership filing and updates when ownership changes, deadline reminders, and one B-BBEE affidavit or eligible free CIPC B-BBEE certificate each year. It includes one on-time R100 CIPC annual return fee for companies with turnover under R1 million. Higher government fees and any existing arrears are charged separately.",
    plusTitle: `${pricing.tiers.plus.name} — launch pricing ${rand(pricing.tiers.plus.annualZar)} per year`,
    plusBody: `Everything in ${pricing.tiers.base.name}, plus help preparing your business for tenders and tax registrations. Plus includes one assisted Central Supplier Database (CSD) registration, retrieval of your SARS income tax number, one update of your SARS registered representative or public officer, and PAYE, UIF and SDL registration. VAT registration is quoted separately, and tax returns are not included.`,
    emailTitle: "Business email — optional add-on, launch pricing",
    emailBody: `Give your business an email address on its own .co.za domain, such as yourname@yourcompany.co.za. Launch pricing is ${rand(pricing.email.domainAnnualZar)} per year for a .co.za domain and ${rand(pricing.email.perUserMonthlyZar)} per user per month for Google Workspace or Microsoft 365 email. Your domain will be registered in your name. Checkout opens soon.`,
  },
  existing: {
    heading: "Already registered your company?",
    body: `If you registered directly with CIPC, through a bank or through another agent, you will be able to use ${brand.name} when it opens. Launch pricing is ${rand(pricing.tiers.base.annualZar)} a year for ${pricing.tiers.base.name} or ${rand(pricing.tiers.plus.annualZar)} a year for ${pricing.tiers.plus.name}. Checkout opens soon.`,
  },
  grow: {
    heading: "Grow your business.",
    intro: "Understand your credit. Prepare for tenders and new customers.",
    tenderHeading: "Prepare for tenders",
    tenderBody: `Read our free guides to the Central Supplier Database (CSD), B-BBEE documents and the company records buyers commonly ask for. When ${brand.name} opens, ${pricing.tiers.plus.name} will help you register on CSD and with SARS. You can also register on CSD yourself for free. Each tender sets its own requirements, and registering a company does not guarantee a contract.`,
    creditHeading: "Understand your credit score",
    creditBody: "Read our free guide to credit scores in South Africa. Learn what a credit report shows, how to check your score for free with an established credit provider, and what to do if you find an error.",
    optInHeading: "Get free money and business guides by email",
    optInBody: "Receive practical tips on credit, starting a business and keeping a company compliant.",
    consent: `Yes, send me marketing emails from ${brand.name} about credit, business setup and compliance. I can unsubscribe at any time.`,
    disclosure: `${brand.name} provides general information, not credit or financial advice. We do not ask for your ID number or credit report to read these guides. If we earn a commission from a provider we link to, we will say so next to the link.`,
  },
  trust: {
    heading: "You stay in control.",
    points: [
      ["You approve every filing.", "We will submit your application only after you have reviewed the details and authorised us to act for you."],
      ["You know what you will pay.", "When checkout opens, it will show the CIPC fee and our service fee separately. Optional services will not be added unless you choose them."],
      ["Your documents stay together.", "Your registration documents and compliance records will be stored in your account."],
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
    body: `Join the waitlist to hear when ${brand.name} opens. Launch pricing for company registration is ${rand(pricing.registration.totalZar)}, including the CIPC fee and your first beneficial ownership filing. Checkout opens soon.`,
  },
} as const;

export const homepageFaqs = [
  {
    q: "When can I register?",
    a: "We're finishing our onboarding checks; waitlist members hear first.",
  },
  {
    q: `What does ${brand.name} help with?`,
    a: `${brand.name} helps you start your business by registering a company, run it with a domain and business email, and stay compliant with an annual plan. Our free credit and tender guides are available now to help you prepare to grow. When ${brand.name} opens, you will be able to start with a new company or bring a company you already have.`,
  },
  {
    q: `How much does it cost to register a company with ${brand.name}?`,
    a: `Launch pricing for a standard private company with a name is ${rand(pricing.registration.totalZar)}, including the ${rand(pricing.registration.cipcNamedZar)} CIPC fee and your initial beneficial ownership filing. Annual compliance, a domain and business email are optional extras. Checkout opens soon.`,
  },
  {
    q: "Can I register directly with CIPC for less?",
    a: `Yes. CIPC BizPortal charges ${rand(pricing.registration.cipcUnnamedZar)} for a company without a name and ${rand(pricing.registration.cipcNamedZar)} for a company with a name. With ${brand.name}, the launch price will cover guided preparation, checks on your details, submission, your initial beneficial ownership filing and document storage.`,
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
    a: `No. Registration will include your initial beneficial ownership filing, and ongoing compliance is optional. Launch pricing is ${rand(pricing.tiers.base.annualZar)} per year for ${pricing.tiers.base.name} and ${rand(pricing.tiers.plus.annualZar)} per year for ${pricing.tiers.plus.name}. Checkout opens soon.`,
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
