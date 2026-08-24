import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class XApiScraperApi implements ICredentialType {
	name = 'xApiScraperApi';

	displayName = 'TwexAPI API';

	icon: Icon = {
		light: 'file:../icons/x-api-scraper-light.svg',
		dark: 'file:../icons/x-api-scraper-dark.svg',
	};

	documentationUrl = 'https://docs.twexapi.io';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			method: 'GET',
			url: 'https://api.twexapi.io/balance',
		},
	};
}
