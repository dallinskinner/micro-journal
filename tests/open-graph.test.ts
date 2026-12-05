import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readMetadata } from '../src/links/open-graph.ts';

const page = 'https://example.com/posts/1';
const tag = (key: string, content: string) => ({ key, content });

void test('prefers Open Graph data', () => {
	assert.deepEqual(
		readMetadata(
			[
				tag('description', 'plain'),
				tag('OG:Title', ' A  title\n'),
				tag('og:description', 'rich'),
				tag('og:site_name', 'Example'),
				tag('og:image', '/a.png'),
			],
			'Page title',
			page,
		),
		{ title: 'A title', description: 'rich', site: 'Example', imageUrl: 'https://example.com/a.png' },
	);
});

void test('falls back to ordinary metadata', () => {
	assert.deepEqual(
		readMetadata([tag('og:title', '  '), tag('description', 'plain')], 'Page title', page),
		{ title: 'Page title', description: 'plain', site: undefined, imageUrl: undefined },
	);
});

void test('ignores unsafe image addresses and shortens long text', () => {
	const result = readMetadata(
		[tag('og:image', 'data:image/png;base64,AA'), tag('description', 'x'.repeat(900))],
		'',
		page,
	);
	assert.equal(result.imageUrl, undefined);
	assert.equal(result.title, undefined);
	assert.equal(result.description?.length, 500);
});
