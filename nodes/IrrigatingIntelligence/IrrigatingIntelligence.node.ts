import {
	NodeApiError,
	NodeConnectionTypes,
	type IDataObject,
	type IExecuteFunctions,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';

export class IrrigatingIntelligence implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Irrigating Intelligence',
		name: 'irrigatingIntelligence',
		icon: {
			light: 'file:irrigating.svg',
			dark: 'file:irrigating.dark.svg',
		},
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Query 15 B2B, Australian KYB/ABN, AusTender, SEC EDGAR, openFDA 510(k), Enrichment, Domain Intel, and RAG APIs',
		defaults: {
			name: 'Irrigating Intelligence',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'irrigatingIntelligenceApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Australian Gov & KYB', value: 'australianGov' },
					{ name: 'SEC, FDA & Hiring Signal', value: 'marketSignals' },
					{ name: 'Web, SEO & RAG Intel', value: 'webRag' },
				],
				default: 'australianGov',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['australianGov'],
					},
				},
				options: [
					{
						name: 'Australian ABN Lookup',
						value: 'abn',
						action: 'Look up a company on the business register',
					},
					{
						name: 'Australian Gov Tenders & Grants',
						value: 'tenders',
						action: 'Search government tenders and grants',
					},
					{
						name: 'Australian Public Holidays',
						value: 'au-holidays',
						action: 'Get public holidays and business days',
					},
					{
						name: 'Unified Australian KYB & Compliance',
						value: 'au-kyb',
						action: 'Run unified business compliance checks',
					},
				],
				default: 'abn',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['marketSignals'],
					},
				},
				options: [
					{
						name: 'Apple App Store Reviews & Sentiment',
						value: 'appstore-reviews',
						action: 'Extract app store reviews and sentiment',
					},
					{
						name: 'Greenhouse, Lever & Ashby Jobs',
						value: 'jobs',
						action: 'Search open company job roles',
					},
					{
						name: 'OpenFDA 510(k) MedTech Clearances',
						value: 'fda-signals',
						action: 'Search medical device clearances and recalls',
					},
					{
						name: 'SEC EDGAR 8-K, S-1 & Form 4 Signals',
						value: 'sec-signals',
						action: 'Search corporate event and insider filings',
					},
					{
						name: 'SEC Form D Funding Signals',
						value: 'sec-form-d',
						action: 'Search private company funding filings',
					},
				],
				default: 'sec-form-d',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['webRag'],
					},
				},
				options: [
					{
						name: 'AI-Readiness & llms.txt Auditor',
						value: 'ai-readiness',
						action: 'Audit website crawler access and readiness',
					},
					{
						name: 'Domain RDAP, MX, SPF & DMARC Intel',
						value: 'domain-intel',
						action: 'Audit domain deliverability and registration age',
					},
					{
						name: 'RSS, Atom & Podcast Feed to JSON',
						value: 'rss-to-json',
						action: 'Parse syndication or podcast feed entries',
					},
					{
						name: 'SEO Metadata & JSON-LD Extractor',
						value: 'seo-meta',
						action: 'Extract page metadata and structured schema',
					},
					{
						name: 'URL & Docs to RAG Markdown',
						value: 'markdown',
						action: 'Convert a documentation page to markdown chunks',
					},
					{
						name: 'Website Contact & Tech Stack Enricher',
						value: 'enrich',
						action: 'Enrich website contacts and tech stack',
					},
				],
				default: 'enrich',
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
					if (operation === 'jobs' || operation === 'rss-to-json') qs.keyword = q;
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
				throw new NodeApiError(this.getNode(), error as JsonObject);
			}
		}

		return [returnData];
	}
}
