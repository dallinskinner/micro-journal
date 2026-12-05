import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseHttpUrl } from '../src/links/url.ts';

void test('accepts web addresses and normalises them', () => {
	assert.equal(parseHttpUrl('  https://example.com  '), 'https://example.com/');
	assert.equal(parseHttpUrl('HTTP://Example.com/a b?q=1#x'), 'http://example.com/a%20b?q=1#x');
});

void test('rejects everything else', () => {
	for (const value of [
		'',
		'example.com',
		'https://',
		'https:///path',
		'https://exa mple.com',
		'javascript:alert(1)',
		'file:///etc/passwd',
		'obsidian://open',
		undefined,
		42,
	]) {
		assert.equal(parseHttpUrl(value), null, String(value));
	}
});
