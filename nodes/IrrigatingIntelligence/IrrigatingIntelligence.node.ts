import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IDataObject,
} from 'n8n-workflow';

export class IrrigatingIntelligence implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Irrigating Intelligence',
		name: 'irrigatingIntelligence',
		icon: 'file:irrigating.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Query 15 B2B, Australian KYB/ABN, AusTender, SEC EDGAR, openFDA 510(k), Enrichment, Domain Intel, and RAG APIs',
		defaults: {
			name: 'Irrigating Intelligence',
		},
		usableAsTool: true,
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'irrigatingIntelligenceApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Australian ABN Lookup (/api/abn)', value: 'abn' },
					{ name: 'Unified Australian KYB & Compliance (/api/au-kyb)', value: 'au-kyb' },
					{ name: 'Australian Gov Tenders & Grants (/api/tenders)', value: 'tenders' },
					{ name: 'SEC Form D Funding Signals (/api/sec-form-d)', value: 'sec-form-d' },
					{ name: 'SEC EDGAR 8-K / S-1 / Form 4 Signals (/api/sec-signals)', value: 'sec-signals' },
					{ name: 'openFDA 510(k) MedTech Clearances (/api/fda-signals)', value: 'fda-signals' },
					{ name: 'Website Contact & Tech Stack Enricher (/api/enrich)', value: 'enrich' },
					{ name: 'Domain RDAP, MX, SPF & DMARC Intel (/api/domain-intel)', value: 'domain-intel' },
					{ name: 'AI-Readiness & llms.txt Auditor (/api/ai-readiness)', value: 'ai-readiness' },
					{ name: 'URL & Docs to RAG Markdown (/api/markdown)', value: 'markdown' },
					{ name: 'SEO Metadata & JSON-LD Extractor (/api/seo-meta)', value: 'seo-meta' },
					{ name: 'Greenhouse, Lever & Ashby Jobs (/api/jobs)', value: 'jobs' },
					{ name: 'Apple App Store Reviews & Sentiment (/api/appstore-reviews)', value: 'appstore-reviews' },
					{ name: 'Australian Public Holidays (/api/au-holidays)', value: 'au-holidays' },
					{ name: 'RSS, Atom & Podcast Feed to JSON (/api/rss-to-json)', value: 'rss-to-json' },
				],
				default: 'abn',
			},
			{
				displayName: 'Query / Keyword',
				name: 'q',
				type: 'string',
				default: '',
				displayOptions: {
					show: {
						operation: ['abn', 'au-kyb', 'tenders', 'sec-form-d', 'sec-signals', 'fda-signals', 'jobs', 'rss-to-json', 'appstore-reviews'],
					},
				},
				description: 'Search keyword, company name, or ABN (for ABN/KYB)',
			},
			{
				displayName: 'Target URL',
				name: 'url',
				type: 'string',
				default: '',
				displayOptions: {
					show: {
						operation: ['enrich', 'markdown', 'ai-readiness', 'seo-meta', 'rss-to-json', 'jobs'],
					},
				},
				description: 'Public website URL (https://example.com)',
			},
			{
				displayName: 'Domain or Email',
				name: 'domain',
				type: 'string',
				default: '',
				displayOptions: {
					show: {
						operation: ['domain-intel'],
					},
				},
				description: 'Domain name or full email address to audit',
			},
			{
				displayName: 'Additional Query Parameters (JSON)',
				name: 'extraParamsJson',
				type: 'string',
				default: '{}',
				description: 'Optional JSON object merged into URL query parameters (e.g. {"limit":10,"state":"CA","days":14})',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				const q = (this.getNodeParameter('q', i, '') as string).trim();
				const url = (this.getNodeParameter('url', i, '') as string).trim();
				const domain = (this.getNodeParameter('domain', i, '') as string).trim();
				const extraRaw = (this.getNodeParameter('extraParamsJson', i, '{}') as string).trim();

				let extra: Record<string, string | number | boolean> = {};
				if (extraRaw && extraRaw !== '{}') {
					extra = JSON.parse(extraRaw) as Record<string, string | number | boolean>;
				}

				const qs: IDataObject = {};
				if (q) {
					if (operation === 'fda-signals') qs.q = q;
					else if (operation === 'jobs' || operation === 'rss-to-json') qs.keyword = q;
					else if (operation === 'appstore-reviews') qs.search = q;
					else qs.q = q;
				}
				if (url) qs.url = url;
				if (domain) {
					if (domain.includes('@')) qs.email = domain;
					else qs.domain = domain;
				}
				for (const [k, v] of Object.entries(extra)) {
					if (v !== undefined && v !== null && String(v).trim() !== '') {
						qs[k] = v;
					}
				}

				const responseData = await this.helpers.httpRequestWithAuthentication.call(
					this,
					'irrigatingIntelligenceApi',
					{
						method: 'GET',
						url: `https://irrigatingintelligence.com/api/${operation}`,
						qs,
						json: true,
					},
				);

				returnData.push({
					json: responseData as IDataObject,
					pairedItem: { item: i },
				});
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}
