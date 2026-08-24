import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

export const TWEXAPI_BASE_URL = 'https://api.twexapi.io';

function hasParameters(parameters: IDataObject): boolean {
	return Object.values(parameters).some(
		(value) => value !== undefined && value !== null && value !== '',
	);
}

export function addOptionalParameter(
	parameters: IDataObject,
	name: string,
	value: string | number | boolean | undefined,
): void {
	if (value !== undefined && value !== '') {
		parameters[name] = value;
	}
}

export function normalizeHandle(value: string): string {
	return value.trim().replace(/^@/, '');
}

export function encodePathSegment(value: string): string {
	return encodeURIComponent(normalizeHandle(value));
}

export function toSearchDate(value: string | undefined): string {
	if (!value) {
		return '';
	}

	return value.slice(0, 10);
}

export function buildTweetSearchBody(
	query: string,
	sortBy: string,
	cursor: string,
	additionalFields: IDataObject,
): IDataObject {
	const searchTerms: string[] = [];

	if (query) {
		searchTerms.push(query);
	}

	const fromUser = normalizeHandle(String(additionalFields.fromUser ?? ''));
	if (fromUser) {
		searchTerms.push(`from:${fromUser}`);
	}

	const lang = String(additionalFields.lang ?? '').trim();
	if (lang) {
		searchTerms.push(`lang:${lang}`);
	}

	const sinceDate = toSearchDate(additionalFields.sinceTime as string | undefined);
	if (sinceDate) {
		searchTerms.push(`since:${sinceDate}`);
	}

	const untilDate = toSearchDate(additionalFields.untilTime as string | undefined);
	if (untilDate) {
		searchTerms.push(`until:${untilDate}`);
	}

	if (additionalFields.verifiedOnly === true) {
		searchTerms.push('filter:verified');
	}

	const body: IDataObject = {
		searchTerms,
		sortBy,
	};
	addOptionalParameter(body, 'next_cursor', cursor);
	return body;
}

export async function twexApiRequest(
	this: IExecuteFunctions,
	method: IHttpRequestMethods,
	endpoint: string,
	query: IDataObject = {},
	body?: IDataObject,
): Promise<IDataObject> {
	const options: IHttpRequestOptions = {
		headers: {
			Accept: 'application/json',
		},
		method,
		url: `${TWEXAPI_BASE_URL}${endpoint}`,
		json: true,
	};

	if (hasParameters(query)) {
		options.qs = query;
	}

	if (body !== undefined) {
		options.body = body;
	}

	try {
		const response = await this.helpers.httpRequestWithAuthentication.call(
			this,
			'xApiScraperApi',
			options,
		);
		return response as IDataObject;
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject);
	}
}
