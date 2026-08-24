import assert from 'node:assert/strict';
import test from 'node:test';

import {
	addOptionalParameter,
	buildTweetSearchBody,
	encodePathSegment,
	normalizeHandle,
	toSearchDate,
	twexApiRequest,
} from '../dist/nodes/XApiScraper/GenericFunctions.js';

const optionalParameterCases = [
	{ label: 'keeps zero', value: 0, expected: { limit: 0 } },
	{ label: 'keeps false', value: false, expected: { limit: false } },
	{ label: 'keeps text', value: 'cursor', expected: { limit: 'cursor' } },
	{ label: 'omits empty text', value: '', expected: {} },
	{ label: 'omits undefined', value: undefined, expected: {} },
];

for (const { label, value, expected } of optionalParameterCases) {
	test(`addOptionalParameter ${label}`, () => {
		const parameters = {};

		addOptionalParameter(parameters, 'limit', value);

		assert.deepEqual(parameters, expected);
	});
}

test('normalizeHandle strips whitespace and leading @', () => {
	assert.equal(normalizeHandle(' @elonmusk '), 'elonmusk');
});

test('encodePathSegment encodes a trimmed handle', () => {
	assert.equal(encodePathSegment(' @elon musk '), 'elon%20musk');
});

test('toSearchDate keeps YYYY-MM-DD and ignores empty values', () => {
	assert.equal(toSearchDate('2026-01-01T00:00:00Z'), '2026-01-01');
	assert.equal(toSearchDate(undefined), '');
	assert.equal(toSearchDate(''), '');
});

test('buildTweetSearchBody composes searchTerms from operators', () => {
	assert.deepEqual(
		buildTweetSearchBody('ai', 'Latest', 'next-page', {
			fromUser: '@openai',
			lang: 'en',
			sinceTime: '2026-01-01T00:00:00Z',
			untilTime: '2026-02-01T00:00:00Z',
			verifiedOnly: true,
		}),
		{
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
	);
});

test('buildTweetSearchBody omits empty optional operators', () => {
	assert.deepEqual(buildTweetSearchBody('from:openai', 'Top', '', { verifiedOnly: false }), {
		searchTerms: ['from:openai'],
		sortBy: 'Top',
	});
});

const requestCases = [
	{
		label: 'omits an empty query',
		method: 'GET',
		endpoint: '/balance',
		query: {},
		expected: {
			headers: { Accept: 'application/json' },
			method: 'GET',
			url: 'https://api.twexapi.io/balance',
			json: true,
		},
	},
	{
		label: 'sends a populated query',
		method: 'GET',
		endpoint: '/twitter/global-trending/tweets',
		query: { country: 'United States', count: 20 },
		expected: {
			headers: { Accept: 'application/json' },
			method: 'GET',
			url: 'https://api.twexapi.io/twitter/global-trending/tweets',
			json: true,
			qs: { country: 'United States', count: 20 },
		},
	},
	{
		label: 'sends a JSON body',
		method: 'POST',
		endpoint: '/twitter/advanced_search/page',
		query: {},
		body: { searchTerms: ['ai'], sortBy: 'Latest' },
		expected: {
			headers: { Accept: 'application/json' },
			method: 'POST',
			url: 'https://api.twexapi.io/twitter/advanced_search/page',
			json: true,
			body: { searchTerms: ['ai'], sortBy: 'Latest' },
		},
	},
];

for (const { label, method, endpoint, query, body, expected } of requestCases) {
	test(`twexApiRequest ${label}`, async () => {
		const requests = [];
		const context = {
			helpers: {
				async httpRequestWithAuthentication(credentialName, options) {
					assert.equal(this, context);
					requests.push({ credentialName, options });
					return { ok: true };
				},
			},
			getNode() {
				return { name: 'TwexAPI' };
			},
		};

		const response = await twexApiRequest.call(context, method, endpoint, query, body);

		assert.deepEqual(response, { ok: true });
		assert.equal(requests.length, 1);
		assert.deepEqual(requests[0], {
			credentialName: 'xApiScraperApi',
			options: expected,
		});
	});
}

test('twexApiRequest wraps request failures', async () => {
	const context = {
		helpers: {
			async httpRequestWithAuthentication() {
				throw new Error('Request failed.');
			},
		},
		getNode() {
			return { name: 'TwexAPI' };
		},
	};

	await assert.rejects(() => twexApiRequest.call(context, 'GET', '/balance'), {
		name: 'NodeApiError',
	});
});
