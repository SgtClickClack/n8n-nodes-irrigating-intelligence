import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class IrrigatingIntelligenceApi implements ICredentialType {
	name = 'irrigatingIntelligenceApi';
	displayName = 'Irrigating Intelligence API';
	icon: Icon = {
		light: 'file:../nodes/IrrigatingIntelligence/irrigating.svg',
		dark: 'file:../nodes/IrrigatingIntelligence/irrigating.dark.svg',
	};
	documentationUrl = 'https://irrigatingintelligence.com/apis';
	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Direct key (kb_free_... or kb_live_...) from https://irrigatingintelligence.com/apis#free-key',
		},
	];
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-API-Key': '={{$credentials.apiKey}}',
			},
		},
	};
	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://irrigatingintelligence.com',
			url: '/api/abn?q=Atlassian&limit=1',
			method: 'GET',
		},
	};
}
