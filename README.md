# n8n-nodes-irrigating-intelligence

Official n8n community node (zero runtime dependencies, `usableAsTool: true` enabled for n8n AI Agents) connecting your workflows to all **15 Irrigating Intelligence B2B, Regulatory & AI/RAG APIs**.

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

1. Grab a free **100-call sandbox key** (no card required) or upgrade (`$19/mo` for 10,000 calls) at https://irrigatingintelligence.com/apis#free-key.
2. In n8n, go to **Settings -> Community Nodes -> Install** and enter `n8n-nodes-irrigating-intelligence`.
3. Add **Irrigating Intelligence API** credentials with your `kb_free_...` or `kb_live_...` key.
4. Connect the node directly into workflows or attach it to an **n8n AI Agent** tool slot (`usableAsTool: true`).
