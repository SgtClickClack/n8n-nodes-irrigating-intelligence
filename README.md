# n8n-nodes-irrigating-intelligence

n8n community node (zero runtime dependencies, `usableAsTool: true` enabled for n8n AI Agents) connecting your workflows to all **15 Irrigating Intelligence B2B, Regulatory & AI/RAG APIs**.

## Included Operations

- Australian ABN & Business Register Lookup (`/api/abn`)
- Unified Australian KYB & Compliance (`/api/au-kyb`)
- Australian Gov Tenders & Grants (`/api/tenders`)
- SEC Form D Operating-Company Funding Signals (`/api/sec-form-d`)
- SEC EDGAR 8-K, S-1 & Form 4 Corporate Signals (`/api/sec-signals`)
- openFDA 510(k) MedTech Clearances & Recalls (`/api/fda-signals`)
- Website Contact, Cloudflare Email & 50+ Tech Stack Enricher (`/api/enrich`)
- Domain RDAP, MX, SPF & DMARC Deliverability Intel (`/api/domain-intel`)
- AI-Readiness, `llms.txt` & AI-Bot Auditor (`/api/ai-readiness`)
- URL & Docs to Clean RAG Markdown Chunker (`/api/markdown`)
- SEO Metadata, OpenGraph & JSON-LD Extractor (`/api/seo-meta`)
- Greenhouse, Lever & Ashby Company Jobs (`/api/jobs`)
- Apple App Store Reviews & Sentiment (`/api/appstore-reviews`)
- Australian Public Holidays & Business Days (`/api/au-holidays`)
- RSS, Atom & Podcast Feed to Clean JSON (`/api/rss-to-json`)

## Setup

1. Grab a free **100-call sandbox key** (no card required), `$5` Starter Credit Pack (`2,500` calls), or upgrade (`$19/mo` for 10,000 calls) at https://irrigatingintelligence.com/apis#free-key.
2. Manage keys, inspect 30-day request logs, run bulk CSV enrichments, or test all 15 endpoints live in the **Developer Portal**: https://irrigatingintelligence.com/dashboard.
3. Live 30-day API uptime & latency telemetry: https://irrigatingintelligence.com/status.
4. In n8n, go to **Settings -> Community Nodes -> Install** and enter `n8n-nodes-irrigating-intelligence`.
5. Add **Irrigating Intelligence API** credentials with your `kb_free_...` or `kb_live_...` key.
6. Pick a resource and operation. Each operation shows its own fields; optional ones are under **Additional Fields**.
7. Connect the node directly into workflows or attach it to an **n8n AI Agent** tool slot (`usableAsTool: true`).

## 6 Importable Workflow Templates (`templates/`)

- `templates/01-australian-kyb-onboarding.json`: Australian KYB check (ABR + ASIC + ACNC + AusTender)
- `templates/02-sec-form-d-to-contacts-hiring.json`: Weekly SEC Form D operating-company monitor
- `templates/03-openfda-510k-medtech-monitor.json`: Weekly openFDA 510(k) MedTech clearance monitor
- `templates/04-ai-readiness-seo-audit.json`: Website AI-Readiness (`llms.txt`) + DMARC deliverability audit
- `templates/05-docs-to-rag-markdown-pipeline.json`: Docs URL to token-counted RAG Markdown chunks
- `templates/06-xero-weekly-supplier-abn-audit.json`: Weekly Xero supplier ABN and GST audit, emails only the suppliers that need attention

## Maintainer Note: Provenance Publishing

Automated releases via `.github/workflows/publish.yml` include `permissions: { id-token: write, contents: read }` and run `npm publish --provenance --access public` for npm OIDC provenance attestation.
