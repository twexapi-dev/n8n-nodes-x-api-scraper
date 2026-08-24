import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import {
	addOptionalParameter,
	buildTweetSearchBody,
	encodePathSegment,
	twexApiRequest,
} from './GenericFunctions';

const UNKNOWN_ERROR = 'Request failed. Review the input and retry.';

export class XApiScraper implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'TwexAPI',
		name: 'xApiScraper',
		icon: {
			light: 'file:x-api-scraper-light.svg',
			dark: 'file:x-api-scraper-dark.svg',
		},
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Search tweets and users, read trending tweets, look up profiles, and view TwexAPI balance. Not affiliated with X Corp.',
		defaults: {
			name: 'TwexAPI',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'xApiScraperApi',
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
					{
						name: 'Account',
						value: 'account',
					},
					{
						name: 'Trend',
						value: 'trend',
					},
					{
						name: 'Tweet',
						value: 'tweet',
					},
					{
						name: 'User',
						value: 'user',
					},
				],
				default: 'tweet',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['account'],
					},
				},
				options: [
					{
						name: 'Get Balance',
						value: 'getBalance',
						description: 'Get the current credit balance',
						action: 'Get credit balance',
					},
				],
				default: 'getBalance',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['trend'],
					},
				},
				options: [
					{
						name: 'Get Tweets',
						value: 'getTweets',
						description: 'Get trending tweets for a country',
						action: 'Get trending tweets',
					},
				],
				default: 'getTweets',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['tweet'],
					},
				},
				options: [
					{
						name: 'Search',
						value: 'search',
						description: 'Search tweets by query',
						action: 'Search tweets',
					},
				],
				default: 'search',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['user'],
					},
				},
				options: [
					{
						name: 'Get',
						value: 'get',
						description: 'Get a user profile by screen name',
						action: 'Get a user',
					},
					{
						name: 'Search',
						value: 'search',
						description: 'Search users by name or username',
						action: 'Search users',
					},
				],
				default: 'search',
			},
			{
				displayName: 'Query',
				name: 'query',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: {
						resource: ['tweet', 'user'],
						operation: ['search'],
					},
				},
				description: 'Words or operators to search for',
			},
			{
				displayName: 'Sort By',
				name: 'sortBy',
				type: 'options',
				displayOptions: {
					show: {
						resource: ['tweet'],
						operation: ['search'],
					},
				},
				options: [
					{
						name: 'Latest',
						value: 'Latest',
					},
					{
						name: 'Top',
						value: 'Top',
					},
				],
				default: 'Latest',
				description: 'Sort order for tweet search results',
			},
			{
				displayName: 'Cursor',
				name: 'cursor',
				type: 'string',
				displayOptions: {
					show: {
						resource: ['tweet'],
						operation: ['search'],
					},
				},
				default: '',
				description: 'Pagination cursor from the previous response',
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: {
					show: {
						resource: ['tweet'],
						operation: ['search'],
					},
				},
				options: [
					{
						displayName: 'From User',
						name: 'fromUser',
						type: 'string',
						default: '',
						description: 'Username to filter by, without @. Added as from:user in searchTerms.',
					},
					{
						displayName: 'Language',
						name: 'lang',
						type: 'string',
						default: '',
						description: 'Language code added as lang:code in searchTerms',
					},
					{
						displayName: 'Since Time',
						name: 'sinceTime',
						type: 'dateTime',
						default: '',
						description: 'Include only tweets after this date. Added as since:YYYY-MM-DD.',
					},
					{
						displayName: 'Until Time',
						name: 'untilTime',
						type: 'dateTime',
						default: '',
						description: 'Include only tweets before this date. Added as until:YYYY-MM-DD.',
					},
					{
						displayName: 'Verified Only',
						name: 'verifiedOnly',
						type: 'boolean',
						default: false,
						description: 'Whether to add filter:verified to searchTerms',
					},
				],
			},
			{
				displayName: 'Target Count',
				name: 'targetCount',
				type: 'number',
				typeOptions: {
					minValue: 1,
					maxValue: 100,
				},
				displayOptions: {
					show: {
						resource: ['user'],
						operation: ['search'],
					},
				},
				default: 20,
				description: 'Maximum number of users to return',
			},
			{
				displayName: 'Screen Name',
				name: 'screenName',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: {
						resource: ['user'],
						operation: ['get'],
					},
				},
				description: 'Username to look up, without @',
			},
			{
				displayName: 'Country',
				name: 'country',
				type: 'string',
				required: true,
				default: 'United States',
				displayOptions: {
					show: {
						resource: ['trend'],
						operation: ['getTweets'],
					},
				},
				description: 'Country name or slug from GET /twitter/global-trending/countries',
			},
			{
				displayName: 'Topic',
				name: 'topic',
				type: 'string',
				displayOptions: {
					show: {
						resource: ['trend'],
						operation: ['getTweets'],
					},
				},
				default: '',
				description: 'Optional topic name or slug from GET /twitter/global-trending/topics',
			},
			{
				displayName: 'Content',
				name: 'content',
				type: 'string',
				displayOptions: {
					show: {
						resource: ['trend'],
						operation: ['getTweets'],
					},
				},
				default: '',
				description: 'Optional content tag from GET /twitter/global-trending/contents',
			},
			{
				displayName: 'Count',
				name: 'count',
				type: 'number',
				typeOptions: {
					minValue: 1,
					maxValue: 100,
				},
				displayOptions: {
					show: {
						resource: ['trend'],
						operation: ['getTweets'],
					},
				},
				default: 20,
				description: 'Maximum number of tweets to return',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const responseData = await executeItem.call(this, i);

				returnData.push({
					json: responseData,
					pairedItem: {
						item: i,
					},
				});
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: {
							error: error instanceof Error ? error.message : UNKNOWN_ERROR,
						},
						pairedItem: {
							item: i,
						},
					});
					continue;
				}

				rethrowExecutionError.call(this, error, i);
			}
		}

		return [returnData];
	}
}

function rethrowExecutionError(this: IExecuteFunctions, error: unknown, itemIndex: number): never {
	if (error instanceof NodeApiError || error instanceof NodeOperationError) {
		throw error;
	}

	throw new NodeOperationError(this.getNode(), error as Error, { itemIndex });
}

async function executeItem(this: IExecuteFunctions, itemIndex: number): Promise<IDataObject> {
	const resource = this.getNodeParameter('resource', itemIndex) as string;
	const operation = this.getNodeParameter('operation', itemIndex) as string;

	if (resource === 'account' && operation === 'getBalance') {
		return await twexApiRequest.call(this, 'GET', '/balance');
	}

	if (resource === 'tweet' && operation === 'search') {
		const body = buildTweetSearchBody(
			this.getNodeParameter('query', itemIndex) as string,
			this.getNodeParameter('sortBy', itemIndex) as string,
			this.getNodeParameter('cursor', itemIndex) as string,
			this.getNodeParameter('additionalFields', itemIndex) as IDataObject,
		);

		return await twexApiRequest.call(this, 'POST', '/twitter/advanced_search/page', {}, body);
	}

	if (resource === 'user' && operation === 'search') {
		const keyword = encodePathSegment(this.getNodeParameter('query', itemIndex) as string);
		const targetCount = this.getNodeParameter('targetCount', itemIndex) as number;

		return await twexApiRequest.call(
			this,
			'GET',
			`/twitter/search-user/${keyword}/${targetCount}`,
		);
	}

	if (resource === 'user' && operation === 'get') {
		const screenName = encodePathSegment(this.getNodeParameter('screenName', itemIndex) as string);

		return await twexApiRequest.call(this, 'GET', `/twitter/${screenName}/about`);
	}

	if (resource === 'trend' && operation === 'getTweets') {
		const query: IDataObject = {
			country: this.getNodeParameter('country', itemIndex),
			count: this.getNodeParameter('count', itemIndex),
		};
		addOptionalParameter(query, 'topic', this.getNodeParameter('topic', itemIndex) as string);
		addOptionalParameter(query, 'content', this.getNodeParameter('content', itemIndex) as string);

		return await twexApiRequest.call(this, 'GET', '/twitter/global-trending/tweets', query);
	}

	return {};
}
