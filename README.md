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

## Installation

### n8n Cloud (nodes panel)

Only the instance owner or an admin can install a verified community node; other members can use it once it is installed.

1. In the n8n Cloud Admin Panel, check that **Verified community nodes** is turned on.
2. Open a workflow and open the nodes panel (select **+** or press **N**).
3. Search for **Irrigating Intelligence**.
4. Under **More from the community**, select the node, then select **Install**.
5. Add the node to your workflow.

n8n Cloud installs the version n8n has verified, which can be older than the latest release on npm. See the [n8n guide to installing verified community nodes](https://docs.n8n.io/integrations/community-nodes/installation-and-management/install-verified-community-nodes).

### Self-hosted n8n

Go to **Settings > Community Nodes > Install** and enter `n8n-nodes-irrigating-intelligence`.

## Authentication

1. Get a free API key (250 calls a month, no card) at https://irrigatingintelligence.com/apis#free-key. Free keys start with `kb_free_`, paid keys with `kb_live_`.
2. In n8n, open **Credentials > Add credential**, choose **Irrigating Intelligence API** and paste the key into **API Key**.
3. Click **Save**. n8n tests the key with a one-result ABN search. The node sends the key in the `X-API-Key` header on every request.

Each successful call uses one credit; failed calls are refunded. Usage and keys can be managed at https://irrigatingintelligence.com/dashboard.

## Usage example: look up an Australian business

1. Add the **Irrigating Intelligence** node after any trigger (for example **Manual Trigger**).
2. Select the credential you created.
3. Set **Operation** to **Australian ABN Lookup**.
4. Set **Search By** to **Business Name** and **Business Name** to `Atlassian`. To check one known business instead, set **Search By** to **ABN** and enter the 11-digit ABN, for example `53102443916`.
5. Optional: under **Additional Fields**, set **Max Results** (default 5).
6. Click **Execute step**.

Sample output (one result shown, trimmed):

```json
{
  "query": "Atlassian",
  "activeOnly": true,
  "count": 3,
  "results": [
    {
      "abn": "53102443916",
      "abnFormatted": "53 102 443 916",
      "entityName": "ATLASSIAN PTY LTD",
      "abnStatus": "Active",
      "isActive": true,
      "entityType": "Australian Private Company",
      "gstRegistered": true,
      "gstEffectiveFrom": "08 Oct 2002",
      "state": "NSW",
      "postcode": "2000",
      "acn": "102443916",
      "abrUrl": "https://abr.business.gov.au/ABN/View/53102443916"
    }
  ]
}
```

Use the fields in later nodes, for example an **IF** node on `{{ $json.results[0].gstRegistered }}` to stop paying suppliers that are not registered for GST.

**Australian Public Holidays** returns the current year (in the workflow timezone) while **Year** is `0`. Enter a year from `2000` to `2100`, such as `2028`, to fetch a specific one; any other value stops with an error before a request is sent.

Every operation works the same way: pick it under **Operation**, fill in the required fields, and find optional filters under **Additional Fields**. The node can also be attached to an **AI Agent** as a tool.

## Resources

- API reference: https://irrigatingintelligence.com/docs
- Status: https://irrigatingintelligence.com/status

## 6 Importable Workflow Templates (`templates/`)

- `templates/01-australian-kyb-onboarding.json`: Australian supplier onboarding check. Tests the ABN format, looks up ABN and GST status and the email domain, then sorts each supplier into ready, finance review, hold or manual check
- `templates/02-sec-form-d-to-contacts-hiring.json`: Weekly SEC Form D operating-company monitor
- `templates/03-openfda-510k-medtech-monitor.json`: Weekly openFDA 510(k) MedTech clearance monitor
- `templates/04-ai-readiness-seo-audit.json`: Website AI-Readiness (`llms.txt`) + DMARC deliverability audit
- `templates/05-docs-to-rag-markdown-pipeline.json`: Docs URL to token-counted RAG Markdown chunks
- `templates/06-xero-weekly-supplier-abn-audit.json`: Weekly Xero supplier ABN and GST audit, emails only the suppliers that need attention

## Maintainer Note: Checking Templates

After `npm run build`, run `node scripts/validate-templates.mjs --self-test`. It checks every workflow in `templates/` against the built node (operations, fields, versions, connections) and proves that broken templates are caught.

## Maintainer Note: Pull Request Checks

`.github/workflows/ci.yml` runs `npm run lint`, `npm run build` and `npm test` on pull requests and pushes to `main`. It never publishes.

## Maintainer Note: Provenance Publishing

Automated releases via `.github/workflows/publish.yml` include `permissions: { id-token: write, contents: read }` and run `npm publish --provenance --access public` for npm OIDC provenance attestation.
