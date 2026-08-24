import assert from 'node:assert/strict';
import test from 'node:test';

import { XApiScraperApi } from '../dist/credentials/XApiScraperApi.credentials.js';

test('credentials match the public authentication contract', () => {
	const credential = new XApiScraperApi();

	assert.equal(credential.name, 'xApiScraperApi');
	assert.equal(credential.displayName, 'TwexAPI API');
	assert.equal(credential.documentationUrl, 'https://docs.twexapi.io');
	assert.deepEqual(credential.authenticate, {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	});
	assert.deepEqual(credential.test, {
		request: {
			method: 'GET',
			url: 'https://api.twexapi.io/balance',
		},
	});
	assert.equal(credential.properties[0]?.typeOptions?.password, true);
});
