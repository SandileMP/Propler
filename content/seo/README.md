# Propler launch content for Web Builder

Prepared 27 December 2026. This folder contains the full copy for the 15 launch pages of https://propler.co.za/. Pricing is Option C, which matches the launch pricing approved on 27 December 2026. See also the developer handoff at \`/workspace/seo/web-builder-handoff.md\`.

## Files

| # | File | URL | JSON-LD, in addition to BreadcrumbList and FAQPage |
| --- | --- | --- | --- |
| 1 | \`register-a-company.md\` | \`/register-a-company\` | Service |
| 2 | \`how-to-register-a-company.md\` | \`/how-to-register-a-company\` | Article |
| 3 | \`cipc-annual-returns.md\` | \`/cipc-annual-returns\` | Article, Service |
| 4 | \`compliance.md\` | \`/compliance\` | Service |
| 5 | \`after-registering-a-company.md\` | \`/after-registering-a-company\` | Article |
| 6 | \`csd-registration.md\` | \`/guides/csd-registration\` | Article, Service |
| 7 | \`b-bbee-affidavit.md\` | \`/guides/b-bbee-affidavit\` | Article, Service |
| 8 | \`beneficial-ownership.md\` | \`/beneficial-ownership\` | Article, Service |
| 9 | \`company-registration-cost.md\` | \`/company-registration-cost\` | Article |
| 10 | \`sars-company-registration.md\` | \`/sars-company-registration\` | Article |
| 11 | \`business-email.md\` | \`/business-email\` | Service |
| 12 | \`uif-coida-registration.md\` | \`/uif-coida-registration\` | Article |
| 13 | \`vat-registration.md\` | \`/vat-registration\` | Article |
| 14 | \`co-za-domain.md\` | \`/co-za-domain\` | Service |
| 15 | \`good-credit-score.md\` | \`/credit-score/good-credit-score\` | Article |

Other files, not for publication as pages:

- \`search-console-bing-setup.md\`: setup and monitoring instructions for Google Search Console, Bing Webmaster Tools and IndexNow.
- \`README.md\`: this file.

## Front matter mapping

Each page starts with YAML front matter.

| Front matter field | Page field |
| --- | --- |
| \`title\` | \`<title>\`, \`og:title\` and Twitter title. Use as written; do not append another brand suffix. |
| \`meta_description\` | \`<meta name="description">\` and \`og:description\`. |
| \`h1\` | The single H1. The same H1 is repeated at the start of the Markdown body; render only one. |
| \`canonical\` | Absolute self-referencing \`<link rel="canonical">\` and \`og:url\`. |
| \`breadcrumb\` | Ordered list of \`name\` and absolute \`url\`. Render as visible breadcrumbs. The last item is the current page. |
| \`primary_keyword\` | Content metadata and the keyword map. Do not output as a meta keywords tag. |
| \`secondary_keywords\` | Content metadata and the keyword map. |
| \`last_reviewed\` | Visible last-reviewed date and Article \`dateModified\`. |
| \`author\` | Visible author byline. Replace \`[AUTHOR]\` with a real person or approved organisation. |
| \`reviewer\` | Visible reviewer byline. Replace \`[REVIEWER]\` with the real reviewer. |
| \`schema_types\` | The structured data types included on the page. |
| \`cta\` | Waitlist button label, type and suggested service interest. |

## Rendering the body

- The body follows this order: breadcrumbs, H1, answer-first opening, byline, key facts table, pricing and independence notices, question-style H2 sections, waitlist CTA, FAQs, official sources, and JSON-LD.
- If the site template renders breadcrumbs, the H1 or the byline from front matter, remove the duplicate elements from the imported body.
- Replace the bold **Join the waitlist** line with the site's waitlist button or form. No public waitlist URL was specified, so the copy does not link to an invented route. Collect only an email address and optional service interest, with separate, unticked marketing consent.
- Keep checkout disabled. Keep all prices labelled as provisional launch prices, and keep the notice "Propler is not taking orders yet. Join the waitlist to hear when registration opens." beside prices and CTAs.
- Keep the independence notice on every service page and in the footer.
- Render FAQs as visible HTML. If they are accordions, keep the answers in the initial HTML.
- Paste the final \`<script type="application/ld+json">\` block into the initial HTML. It is one \`@graph\`. If the site generates its own structured data, use only one version.
- The JSON-LD omits Offer, address and sameAs. It also omits Article \`author\`, \`image\` and \`datePublished\`, because those are not yet known. Add them when publishing, matching the visible page. Reference the shared Organisation \`https://propler.co.za/#organization\`, which the handoff places on the home and About pages.
- If any visible FAQ changes, update the FAQPage data to match.
- Internal links point only to the 15 launch pages and the home page. Add links to later supporting pages, such as \`/pricing\`, when those pages are published.
- Link to \`/credit-score/good-credit-score\` from the home page, because the credit hub is not part of this launch. Its breadcrumb is Home > Good credit score until that hub exists.

## Credit page

Keep the disclaimer at the top of \`good-credit-score.md\`. Do not add credit-check forms, credit offers or pop-ups. All credit links are plain links, and no affiliate disclosure is included because no paid links are used. The credit page has only a low-key waitlist CTA for business setup services; if you prefer to keep the page purely educational, replace that CTA with a link to the National Credit Regulator. Keep any credit newsletter subscribers separate, with separate consent.

## Items marked [VERIFY]

All remaining markers concern one fact: **whether direct CSD registration is free**. CSD and National Treasury pages confirm that suppliers can register themselves, but no official page retrieved on 27 December 2026 explicitly stated that direct registration is free.

| File | Location |
| --- | --- |
| \`csd-registration.md\` | Key facts table, Official cost row |
| \`csd-registration.md\` | Section "How much does CSD registration cost?" |
| \`csd-registration.md\` | FAQ "How much does it cost to register a company on CSD?" |
| \`csd-registration.md\` | JSON-LD copy of the same FAQ answer |

Confirm this with CSD or National Treasury and link the official statement, or remove the claim from all four places. For example, the key facts row can say "Suppliers can register themselves directly on CSD."

## Other items to complete before publishing

- Replace \`[AUTHOR]\` and \`[REVIEWER]\` in the front matter and visible byline of all 15 pages.
- Add the actual publication date.
- Confirm VAT wording with an accountant before stating whether Propler prices include VAT. The copy makes no claim about this.
- The developer handoff says to fail the production build if any bracketed placeholder remains.
