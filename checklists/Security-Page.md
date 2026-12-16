# Security and hosting page (`/security.html`)

Design: artifact ED7aw9aTFPFCjsTLQ4ezpY, boards "Vorschlag: Sicherheit & Hosting (Desktop)", "Vorschlag: Telefon", "Heute".
Branch: `feature/remaining-pages-redesign`.

## Decisions (H1–H5, approved 2026-12-16)
- H1: own Company page instead of the raw `websites/PVAD.Demo/SECURITY_AND_HOSTING.md`; the footer link and the Support side box point to it. The Markdown file stays as an internal note and is no longer linked.
- H2: head with "Report a security problem" and "Privacy and contract documents", four short facts, four sections with a page index (documents, accounts, browser storage, demos).
- H3: Cloud vs on-premises responsibilities side by side.
- H4: security reports go to `support@pvade.com` (subject "PVADE security report"); no promised response time.
- H5: only statements backed by the legal texts, the cookie and storage policy or the demos; open legal points carry a "Pending" badge.

## Checklist
- [x] `src/securityPage.js` + route `/security(.html)`, `security.html` entry, Vite input, `companyPage('security')`.
- [x] Footer "Developers → Security and hosting" on every website; Support side box links the page.
- [x] Route allowlist `deploy/websites/route-patterns.env.example` includes `security`.
- [x] Styles in `PVAD.Company/src/site.css` (desktop, phone, 320 px, reduced motion; link targets ≥ 44 px).
- [x] Node test `securityPage.test.js` (route, no Markdown link, mail without response-time promise, no unbacked claims, Pending markers).
- [x] Browser test in `company-redesign.spec.ts` (desktop + phone); axe WCAG 2.1 AA clean at 1440, 390 and 320 px.
- [x] Release fragment `company-security-and-hosting-page`.

## Before launch (outside this change)
- Legal and content review of every statement; update "Last updated" when it changes.
- Replace the Pending points once region, retention periods and the DPA are approved.
- Optional: dedicated security address and `/.well-known/security.txt`.
- Pre-existing: the Migration product test in `company-redesign.spec.ts` expects demo routes without a hyphen (`#try/migrate-code` fails).
