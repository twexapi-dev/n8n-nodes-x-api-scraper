import { copyFile, mkdir } from 'node:fs/promises';

const assets = [
	['package.json', 'dist/package.json'],
	['icons/x-api-scraper-dark.svg', 'dist/icons/x-api-scraper-dark.svg'],
	['icons/x-api-scraper-light.svg', 'dist/icons/x-api-scraper-light.svg'],
	['icons/x-api-scraper.svg', 'dist/icons/x-api-scraper.svg'],
	['nodes/XApiScraper/XApiScraper.node.json', 'dist/nodes/XApiScraper/XApiScraper.node.json'],
	['nodes/XApiScraper/x-api-scraper-dark.svg', 'dist/nodes/XApiScraper/x-api-scraper-dark.svg'],
	['nodes/XApiScraper/x-api-scraper-light.svg', 'dist/nodes/XApiScraper/x-api-scraper-light.svg'],
	['nodes/XApiScraper/x-api-scraper.svg', 'dist/nodes/XApiScraper/x-api-scraper.svg'],
];

await mkdir(new URL('../dist/icons', import.meta.url), { recursive: true });
await mkdir(new URL('../dist/nodes/XApiScraper', import.meta.url), { recursive: true });

await Promise.all(
	assets.map(([source, destination]) =>
		copyFile(new URL(`../${source}`, import.meta.url), new URL(`../${destination}`, import.meta.url)),
	),
);
