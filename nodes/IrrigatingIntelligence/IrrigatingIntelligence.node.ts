import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type INodeExecutionData,
	type INodeProperties,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';

const BASE_URL = 'https://irrigatingintelligence.com/api';

/** The years the public holidays API covers. */
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

/** Shows a field only for the given operation(s). */
function forOps(...operation: string[]) {
	return { show: { operation } };
}

const AU_STATES = [
	{ name: 'Australian Capital Territory', value: 'ACT' },
	{ name: 'National Holidays Only', value: 'NAT' },
	{ name: 'New South Wales', value: 'NSW' },
	{ name: 'Northern Territory', value: 'NT' },
	{ name: 'Queensland', value: 'QLD' },
	{ name: 'South Australia', value: 'SA' },
	{ name: 'Tasmania', value: 'TAS' },
	{ name: 'Victoria', value: 'VIC' },
	{ name: 'Western Australia', value: 'WA' },
];

function maxResults(defaultValue: number, maxValue: number): INodeProperties {
	return {
		displayName: 'Max Results',
		name: 'maxResults',
		type: 'number',
		typeOptions: { minValue: 1, maxValue },
		default: defaultValue,
		description: `Maximum number of results to return (1 to ${maxValue})`,
	};
}

function lookbackDays(defaultValue: number, maxValue: number): INodeProperties {
	return {
		displayName: 'Lookback Days',
		name: 'days',
		type: 'number',
		typeOptions: { minValue: 1, maxValue },
		default: defaultValue,
		description: `How many days back to search (1 to ${maxValue})`,
	};
}

function keyword(description: string): INodeProperties {
	return { displayName: 'Keyword', name: 'keyword', type: 'string', default: '', description };
}

function usState(): INodeProperties {
	return {
		displayName: 'US State',
		name: 'usState',
		type: 'string',
		default: '',
		placeholder: 'CA',
		description: 'Two-letter US state code, for example CA or NY',
	};
}

function urlField(operation: string, description: string, placeholder: string): INodeProperties {
	return {
		displayName: 'URL',
		name: 'url',
		type: 'string',
		required: true,
		default: '',
		placeholder,
		description,
		displayOptions: forOps(operation),
	};
}

function additionalFields(operation: string, options: INodeProperties[]): INodeProperties {
	return {
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps(operation),
		options,
	};
}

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
		description:
			'Query 15 B2B, Australian KYB/ABN, AusTender, SEC EDGAR, openFDA 510(k), Enrichment, Domain Intel, and RAG APIs',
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
				displayOptions: { show: { resource: ['australianGov'] } },
				options: [
					{ name: 'Australian ABN Lookup', value: 'abn', action: 'Look up a company on the business register' },
					{
						name: 'Australian Gov Tenders & Grants',
						value: 'tenders',
						action: 'Search government tenders and grants',
					},
					{ name: 'Australian Public Holidays', value: 'au-holidays', action: 'Get public holidays and business days' },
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
				displayOptions: { show: { resource: ['marketSignals'] } },
				options: [
					{
						name: 'Apple App Store Reviews & Sentiment',
						value: 'appstore-reviews',
						action: 'Extract app store reviews and sentiment',
					},
					{ name: 'Greenhouse, Lever & Ashby Jobs', value: 'jobs', action: 'Search open company job roles' },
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
					{ name: 'SEC Form D Funding Signals', value: 'sec-form-d', action: 'Search private company funding filings' },
				],
				default: 'sec-form-d',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['webRag'] } },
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
					{ name: 'URL & Docs to RAG Markdown', value: 'markdown', action: 'Convert a documentation page to markdown chunks' },
					{
						name: 'Website Contact & Tech Stack Enricher',
						value: 'enrich',
						action: 'Enrich website contacts and tech stack',
					},
				],
				default: 'enrich',
			},

			// ----- Australian ABN Lookup and Unified KYB -----
			{
				displayName: 'Search By',
				name: 'searchBy',
				required: true,
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'ABN', value: 'abn' },
					{ name: 'Business Name', value: 'name' },
				],
				default: 'abn',
				displayOptions: forOps('abn', 'au-kyb'),
			},
			{
				displayName: 'ABN',
				name: 'abn',
				type: 'string',
				required: true,
				default: '',
				placeholder: '53102443916',
				description: '11-digit Australian Business Number',
				displayOptions: { show: { operation: ['abn', 'au-kyb'], searchBy: ['abn'] } },
			},
			{
				displayName: 'Business Name',
				name: 'businessName',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'Atlassian',
				description: 'Business, company or charity name to search for',
				displayOptions: { show: { operation: ['abn', 'au-kyb'], searchBy: ['name'] } },
			},
			additionalFields('abn', [
				{
					displayName: 'Active Only',
					name: 'activeOnly',
					type: 'boolean',
					default: true,
					description: 'Whether to return only ABNs that are currently active',
				},
				maxResults(5, 20),
				{
					displayName: 'State',
					name: 'auState',
					type: 'options',
					options: AU_STATES.filter((s) => s.value !== 'NAT'),
					default: 'NSW',
					description: 'Only return businesses whose main location is in this state or territory',
				},
			]),
			additionalFields('au-kyb', [
				{
					displayName: 'Include Tenders',
					name: 'includeTenders',
					type: 'boolean',
					default: true,
					description: 'Whether to include AusTender government contracts won by the business',
				},
			]),

			// ----- Australian Gov Tenders & Grants -----
			additionalFields('tenders', [
				{
					displayName: 'Agency',
					name: 'agency',
					type: 'string',
					default: '',
					description: 'Only return notices from agencies whose name contains this text',
				},
				keyword('Only return notices matching these words. Separate several keywords with commas.'),
				maxResults(15, 100),
				{
					displayName: 'Source',
					name: 'source',
					type: 'options',
					options: [
						{ name: 'All', value: 'all' },
						{ name: 'AusTender (Tenders)', value: 'austender' },
						{ name: 'GrantConnect (Grants)', value: 'grantconnect' },
					],
					default: 'all',
					description: 'Which register to search',
				},
			]),

			// ----- Australian Public Holidays -----
			{
				displayName: 'State',
				name: 'holidayState',
				required: true,
				type: 'options',
				options: AU_STATES,
				default: 'NAT',
				description: 'State or territory whose holidays to return',
				displayOptions: forOps('au-holidays'),
			},
			{
				displayName: 'Year',
				name: 'year',
				required: true,
				type: 'number',
				typeOptions: { minValue: 0, maxValue: MAX_YEAR },
				default: 0,
				description: 'Calendar year from 2000 to 2100, for example 2027. Leave at 0 to use the current year in the workflow timezone.',
				displayOptions: forOps('au-holidays'),
			},
			additionalFields('au-holidays', [
				{
					displayName: 'Add Business Days',
					name: 'addBusinessDays',
					type: 'number',
					default: 10,
					description: 'Count this many business days forward from the From Date. Needs From Date.',
				},
				{
					displayName: 'From Date',
					name: 'fromDate',
					type: 'dateTime',
					default: '',
					description: 'Start date for a business-day calculation',
				},
				{
					displayName: 'To Date',
					name: 'toDate',
					type: 'dateTime',
					default: '',
					description: 'End date: counts the business days between From Date and this date',
				},
			]),

			// ----- SEC Form D -----
			additionalFields('sec-form-d', [
				{
					displayName: 'Exclude Amendments',
					name: 'excludeAmendments',
					type: 'boolean',
					default: true,
					description: 'Whether to leave out amended (D/A) filings',
				},
				keyword('Only return filings matching this word'),
				lookbackDays(14, 90),
				maxResults(20, 50),
				{
					displayName: 'Operating Companies Only',
					name: 'operatingOnly',
					type: 'boolean',
					default: true,
					description: 'Whether to leave out investment funds, LPs and SPVs',
				},
				usState(),
			]),

			// ----- SEC EDGAR signals -----
			{
				displayName: 'Signal Type',
				name: 'signalType',
				required: true,
				type: 'options',
				options: [
					{ name: 'All', value: 'all' },
					{ name: 'Form 4 and 144 (Insider)', value: 'insider' },
					{ name: 'Form 8-K (Corporate Events)', value: '8k' },
					{ name: 'S-1 and F-1 (IPO)', value: 'ipo' },
				],
				default: 'all',
				description: 'Which filings to return',
				displayOptions: forOps('sec-signals'),
			},
			additionalFields('sec-signals', [
				keyword('Only return filings matching this word'),
				lookbackDays(14, 90),
				maxResults(20, 50),
				usState(),
			]),

			// ----- openFDA -----
			{
				displayName: 'Signal Type',
				name: 'fdaType',
				required: true,
				type: 'options',
				options: [
					{ name: '510(k) Clearances', value: '510k' },
					{ name: 'Device Recalls', value: 'recall' },
				],
				default: '510k',
				description: 'Which openFDA records to return',
				displayOptions: forOps('fda-signals'),
			},
			additionalFields('fda-signals', [
				keyword('Applicant or device name to match'),
				lookbackDays(90, 365),
				maxResults(20, 50),
				{
					displayName: 'Product Code',
					name: 'productCode',
					type: 'string',
					default: '',
					placeholder: 'DQY',
					description: 'Three-letter FDA product code',
				},
				usState(),
			]),

			// ----- Company jobs -----
			{
				displayName: 'ATS Platform',
				name: 'ats',
				required: true,
				type: 'options',
				options: [
					{ name: 'Ashby', value: 'ashby' },
					{ name: 'Greenhouse', value: 'greenhouse' },
					{ name: 'Lever', value: 'lever' },
				],
				default: 'greenhouse',
				description: 'Applicant tracking system the company uses for its job board',
				displayOptions: forOps('jobs'),
			},
			{
				displayName: 'Company Board Slug',
				name: 'slug',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'stripe',
				description: 'The company name in the job board URL, for example "stripe" in boards.greenhouse.io/stripe',
				displayOptions: forOps('jobs'),
			},
			additionalFields('jobs', [
				keyword('Only return roles matching these words. Separate several keywords with commas.'),
				{
					displayName: 'Location',
					name: 'location',
					type: 'string',
					default: '',
					description: 'Only return roles whose location contains this text',
				},
				maxResults(25, 200),
				{
					displayName: 'Remote Only',
					name: 'remoteOnly',
					type: 'boolean',
					default: false,
					description: 'Whether to return only remote roles',
				},
			]),

			// ----- App Store reviews -----
			{
				displayName: 'Find App By',
				name: 'appLookup',
				required: true,
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'App ID', value: 'appId' },
					{ name: 'App Name', value: 'name' },
				],
				default: 'appId',
				displayOptions: forOps('appstore-reviews'),
			},
			{
				displayName: 'App ID',
				name: 'appId',
				type: 'string',
				required: true,
				default: '',
				placeholder: '389801252',
				description: 'Numeric Apple App Store ID',
				displayOptions: { show: { operation: ['appstore-reviews'], appLookup: ['appId'] } },
			},
			{
				displayName: 'App Name',
				name: 'appName',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'Notion',
				description: 'App name to search the App Store for',
				displayOptions: { show: { operation: ['appstore-reviews'], appLookup: ['name'] } },
			},
			additionalFields('appstore-reviews', [
				{
					displayName: 'Country',
					name: 'country',
					type: 'string',
					default: 'us',
					description: 'Two-letter App Store country code',
				},
				{
					displayName: 'Max Rating',
					name: 'maxRating',
					type: 'number',
					typeOptions: { minValue: 1, maxValue: 5 },
					default: 5,
					description: 'Highest star rating to include',
				},
				maxResults(25, 200),
				{
					displayName: 'Min Rating',
					name: 'minRating',
					type: 'number',
					typeOptions: { minValue: 1, maxValue: 5 },
					default: 1,
					description: 'Lowest star rating to include',
				},
			]),

			// ----- Website enrichment -----
			urlField('enrich', 'Company website URL or domain', 'https://linear.app'),
			additionalFields('enrich', [
				{
					displayName: 'Ideal Customer Profile',
					name: 'icp',
					type: 'string',
					default: '',
					description: 'Short description of your ideal customer, used to score the fit',
				},
				{
					displayName: 'Max Pages',
					name: 'maxPages',
					type: 'number',
					typeOptions: { minValue: 1, maxValue: 6 },
					default: 3,
					description: 'How many pages of the site to read (1 to 6)',
				},
				{
					displayName: 'Required Technologies',
					name: 'requiredTech',
					type: 'string',
					default: '',
					placeholder: 'Stripe, HubSpot',
					description: 'Technologies the site must use. Separate several with commas.',
				},
			]),

			// ----- Domain intel -----
			{
				displayName: 'Check By',
				name: 'domainLookup',
				required: true,
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Domain', value: 'domain' },
					{ name: 'Email Address', value: 'email' },
				],
				default: 'domain',
				displayOptions: forOps('domain-intel'),
			},
			{
				displayName: 'Domain',
				name: 'domain',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'stripe.com',
				description: 'Domain name to audit',
				displayOptions: { show: { operation: ['domain-intel'], domainLookup: ['domain'] } },
			},
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'name@email.com',
				required: true,
				default: '',
				description: 'Email address whose domain to audit',
				displayOptions: { show: { operation: ['domain-intel'], domainLookup: ['email'] } },
			},

			// ----- RAG markdown -----
			urlField('markdown', 'Web page or documentation URL to convert', 'https://docs.stripe.com/api'),
			additionalFields('markdown', [
				{
					displayName: 'Chunk Overlap',
					name: 'overlap',
					type: 'number',
					typeOptions: { minValue: 0 },
					default: 200,
					description: 'Characters repeated between neighbouring chunks (at most half the chunk size)',
				},
				{
					displayName: 'Chunk Size',
					name: 'chunkSize',
					type: 'number',
					typeOptions: { minValue: 200 },
					default: 2000,
					description: 'Target number of characters per chunk',
				},
			]),

			// ----- SEO metadata and AI readiness -----
			urlField('seo-meta', 'Web page URL to audit', 'https://stripe.com'),
			urlField('ai-readiness', 'Website URL or domain to audit', 'https://stripe.com'),

			// ----- RSS to JSON -----
			urlField('rss-to-json', 'RSS, Atom or podcast feed URL', 'https://news.ycombinator.com/rss'),
			additionalFields('rss-to-json', [keyword('Only return items containing this word'), maxResults(20, 100)]),
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				const qs = buildQuery(this, operation, i);

				const responseData = await this.helpers.httpRequestWithAuthentication.call(this, 'irrigatingIntelligenceApi', {
					method: 'GET',
					url: `${BASE_URL}/${operation}`,
					qs,
					json: true,
				});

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
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error.message, { itemIndex: i, description: error.description ?? undefined });
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}

		return [returnData];
	}
}

/** Optional fields whose name differs from the API's query parameter. */
const RENAMED: Record<string, string> = { maxResults: 'limit', usState: 'state', auState: 'state' };

/** Operations whose keyword filter is sent as `q`; the others take `keyword`. */
const KEYWORD_AS_Q = new Set(['sec-form-d', 'sec-signals', 'fda-signals']);

/** The calendar year right now in the given IANA timezone. */
function currentYear(timeZone: string): number {
	return Number(new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric' }).format(new Date()));
}

/**
 * The holiday year to request. 0 or empty means the current year; anything else must be a whole
 * year the API covers. Expressions bypass the field's own limits, so the value is checked here.
 */
function holidayYear(ctx: IExecuteFunctions, i: number): number {
	const raw = ctx.getNodeParameter('year', i) as unknown;
	const value = typeof raw === 'string' ? raw.trim() : raw;
	if (value === undefined || value === null || value === '') return currentYear(ctx.getTimezone());

	const year = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
	if (year === 0) return currentYear(ctx.getTimezone());
	if (typeof year === 'number' && Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR) return year;

	throw new NodeOperationError(ctx.getNode(), `Year must be 0 or a whole year from ${MIN_YEAR} to ${MAX_YEAR}`, {
		itemIndex: i,
		description: `Received ${typeof raw === 'number' ? String(raw) : JSON.stringify(raw)}. Use 0 for the current year.`,
	});
}

/** Maps the node's fields to the API's query parameters for one item. */
function buildQuery(ctx: IExecuteFunctions, operation: string, i: number): IDataObject {
	const qs: IDataObject = {};
	const text = (name: string) => (ctx.getNodeParameter(name, i, '') as string).trim();

	switch (operation) {
		case 'abn':
		case 'au-kyb':
			if (ctx.getNodeParameter('searchBy', i) === 'abn') qs.abn = text('abn').replace(/\s+/g, '');
			else qs.q = text('businessName');
			break;
		case 'au-holidays':
			qs.state = ctx.getNodeParameter('holidayState', i);
			qs.year = holidayYear(ctx, i);
			break;
		case 'sec-signals':
			qs.signalType = ctx.getNodeParameter('signalType', i);
			break;
		case 'fda-signals':
			qs.type = ctx.getNodeParameter('fdaType', i);
			break;
		case 'jobs':
			qs.ats = ctx.getNodeParameter('ats', i);
			qs.slug = text('slug');
			break;
		case 'appstore-reviews':
			if (ctx.getNodeParameter('appLookup', i) === 'appId') qs.appId = text('appId');
			else qs.search = text('appName');
			break;
		case 'domain-intel':
			if (ctx.getNodeParameter('domainLookup', i) === 'domain') qs.domain = text('domain');
			else qs.email = text('email');
			break;
		case 'enrich':
		case 'markdown':
		case 'seo-meta':
		case 'ai-readiness':
		case 'rss-to-json':
			qs.url = text('url');
			break;
	}

	for (const [key, value] of Object.entries(qs)) {
		if (value === '') {
			throw new NodeOperationError(ctx.getNode(), `The required field "${key}" is empty`, { itemIndex: i });
		}
	}

	if (operation === 'seo-meta' || operation === 'ai-readiness' || operation === 'domain-intel') return qs;

	const extra = ctx.getNodeParameter('additionalFields', i, {}) as IDataObject;
	for (const [key, value] of Object.entries(extra)) {
		if (value === undefined || value === null || value === '') continue;
		if (key === 'fromDate') qs.from = String(value).slice(0, 10);
		else if (key === 'toDate') qs.to = String(value).slice(0, 10);
		else if (key === 'keyword') qs[KEYWORD_AS_Q.has(operation) ? 'q' : 'keyword'] = value;
		else qs[RENAMED[key] ?? key] = typeof value === 'boolean' ? String(value) : value;
	}
	return qs;
}
