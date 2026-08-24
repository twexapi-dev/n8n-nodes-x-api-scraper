import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

import { XApiScraper } from '../dist/nodes/XApiScraper/XApiScraper.node.js';

const require = createRequire(import.meta.url);
const { NodeApiError, NodeOperationError } = require('n8n-workflow');

function createExecutionContext(parameterSets, options = {}) {
	const requests = [];
	const context = {
		continueOnFail() {
			return options.continueOnFail ?? false;
		},
		getInputData() {
			return parameterSets.map(() => ({ json: {} }));
		},
		getNode() {
			return {
				name: 'TwexAPI',
				type: 'xApiScraper',
				typeVersion: 1,
				position: [0, 0],
				parameters: {},
			};
		},
		getNodeParameter(name, itemIndex) {
			if (options.parameterError !== undefined) {
				throw options.parameterError;
			}

			return parameterSets[itemIndex][name];
		},
		helpers: {
			async httpRequestWithAuthentication(credentialName, requestOptions) {
				assert.equal(this, context);
				requests.push({ credentialName, requestOptions });

				if (options.requestError !== undefined) {
					throw options.requestError;
				}

				return { ok: true };
			},
		},
	};

	return { context, requests };
}

const operationCases = [
	{
		label: 'gets balance',
		parameters: { resource: 'account', operation: 'getBalance' },
		expected: {
			headers: { Accept: 'application/json' },
			method: 'GET',
			url: 'https://api.twexapi.io/balance',
			json: true,
		},
	},
	{
		label: 'searches tweets with every optional field',
		parameters: {
			resource: 'tweet',
			operation: 'search',
			query: 'ai',
			sortBy: 'Latest',
			cursor: 'next-page',
			additionalFields: {
				fromUser: 'openai',
				lang: 'en',
				sinceTime: '2026-01-01T00:00:00Z',
				untilTime: '2026-02-01T00:00:00Z',
				verifiedOnly: true,
			},
		},
		expected: {
			headers: { Accept: 'application/json' },
			method: 'POST',
			url: 'https://api.twexapi.io/twitter/advanced_search/page',
			json: true,
			body: {
				searchTerms: [
					'ai',
					'from:openai',
					'lang:en',
					'since:2026-01-01',
					'until:2026-02-01',
					'filter:verified',
				],
				sortBy: 'Latest',
				next_cursor: 'next-page',
			},
		},
	},
	{
		label: 'searches users with a path count',
		parameters: {
			resource: 'user',
			operation: 'search',
			query: 'openai',
			targetCount: 20,
		},
		expected: {
			headers: { Accept: 'application/json' },
			method: 'GET',
			url: 'https://api.twexapi.io/twitter/search-user/openai/20',
			json: true,
		},
	},
	{
		label: 'gets a user profile',
		parameters: {
			resource: 'user',
			operation: 'get',
			screenName: '@elonmusk',
		},
		expected: {
			headers: { Accept: 'application/json' },
			method: 'GET',
			url: 'https://api.twexapi.io/twitter/elonmusk/about',
			json: true,
		},
	},
	{
		label: 'gets trending tweets without empty filters',
		parameters: {
			resource: 'trend',
			operation: 'getTweets',
			country: 'United States',
			count: 20,
			topic: '',
			content: '',
		},
		expected: {
			headers: { Accept: 'application/json' },
			method: 'GET',
			url: 'https://api.twexapi.io/twitter/global-trending/tweets',
			json: true,
			qs: { country: 'United States', count: 20 },
		},
	},
	{
		label: 'gets trending tweets with optional filters',
		parameters: {
			resource: 'trend',
			operation: 'getTweets',
			country: 'United States',
			count: 30,
			topic: 'Technology',
			content: 'news',
		},
		expected: {
			headers: { Accept: 'application/json' },
			method: 'GET',
			url: 'https://api.twexapi.io/twitter/global-trending/tweets',
			json: true,
			qs: { country: 'United States', count: 30, topic: 'Technology', content: 'news' },
		},
	},
];

for (const { label, parameters, expected } of operationCases) {
	test(`execute ${label}`, async () => {
		const { context, requests } = createExecutionContext([parameters]);

		const result = await new XApiScraper().execute.call(context);

		assert.deepEqual(result, [
			[
				{
					json: { ok: true },
					pairedItem: { item: 0 },
				},
			],
		]);
		assert.equal(requests.length, 1);
		assert.deepEqual(requests[0], {
			credentialName: 'xApiScraperApi',
			requestOptions: expected,
		});
	});
}

test('execute returns empty data for an unsupported operation', async () => {
	const { context, requests } = createExecutionContext([
		{ resource: 'unknown', operation: 'unknown' },
	]);

	const result = await new XApiScraper().execute.call(context);

	assert.deepEqual(result, [[{ json: {}, pairedItem: { item: 0 } }]]);
	assert.deepEqual(requests, []);
});

test('execute preserves API errors when continue-on-fail is disabled', async () => {
	const { context } = createExecutionContext(
		[{ resource: 'account', operation: 'getBalance' }],
		{ requestError: new Error('Request failed.') },
	);

	await assert.rejects(() => new XApiScraper().execute.call(context), NodeApiError);
});

test('execute returns an error item when continue-on-fail is enabled', async () => {
	const { context } = createExecutionContext(
		[{ resource: 'account', operation: 'getBalance' }],
		{ continueOnFail: true, requestError: new Error('Request failed.') },
	);

	const result = await new XApiScraper().execute.call(context);

	assert.equal(result[0].length, 1);
	assert.equal(result[0][0].pairedItem.item, 0);
	assert.equal(typeof result[0][0].json.error, 'string');
	assert.ok(result[0][0].json.error.length > 0);
});

test('execute reports a safe fallback for non-error failures', async () => {
	const { context } = createExecutionContext(
		[{ resource: 'account', operation: 'getBalance' }],
		{ continueOnFail: true, parameterError: 'Invalid parameter.' },
	);

	const result = await new XApiScraper().execute.call(context);

	assert.equal(result[0][0].json.error, 'Request failed. Review the input and retry.');
	assert.equal(result[0][0].pairedItem.item, 0);
});

test('execute wraps unexpected errors with item context', async () => {
	const { context } = createExecutionContext(
		[{ resource: 'account', operation: 'getBalance' }],
		{ parameterError: new Error('Invalid parameter.') },
	);

	await assert.rejects(() => new XApiScraper().execute.call(context), NodeOperationError);
});
