import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildConversationBody, hasMessages } from '../src/conversation/format.ts';
import { looksLikeMarkdown, tidyPasted } from '../src/conversation/paste.ts';

void test('builds callouts, quoting every line', () => {
	assert.equal(
		buildConversationBody('A  chat', ' Claude ', [
			{ role: 'me', text: 'Hi **there**' },
			{ role: 'llm', text: '\n\nFirst\n\n- a\n- b\n\n```js\nlet x = 1;\n```\n\n' },
		]),
		'# A chat\n\n> [!me]\n> Hi **there**\n\n> [!llm] Claude\n> First\n>\n> - a\n> - b\n>\n> ```js\n> let x = 1;\n> ```',
	);
});

void test('skips empty messages and handles a missing title or model', () => {
	assert.equal(
		buildConversationBody('', '', [
			{ role: 'me', text: '   ' },
			{ role: 'llm', text: 'Hello\r\nworld  ' },
		]),
		'> [!llm] LLM\n> Hello\n> world',
	);
	assert.equal(hasMessages([{ role: 'me', text: ' \n' }]), false);
	assert.equal(hasMessages([{ role: 'me', text: 'x' }]), true);
});

void test('keeps indentation and quotes inside a message', () => {
	assert.equal(
		buildConversationBody('', 'GPT', [{ role: 'llm', text: '1. one\n    more\n> quoted' }]),
		'> [!llm] GPT\n> 1. one\n>     more\n> > quoted',
	);
});

void test('recognises text that is already markdown', () => {
	for (const text of [
		'# Heading\n\ntext',
		'Intro\n\n- one\n- two',
		'1. one\n2. two',
		'Some **bold** text',
		'Use `code` here',
		'> quoted',
		'```js\nlet x\n```',
		'See [the page](https://example.com)',
		'| a | b |\n|---|---|',
	]) {
		assert.equal(looksLikeMarkdown(text), true, text);
	}
	for (const text of [
		'Plain words, nothing special.',
		'\u2022 a bullet character\n\u2022 another',
		'Citation [1] (https://example.com) with a space',
		'2026 was a year. 3) not a list in the middle',
	]) {
		assert.equal(looksLikeMarkdown(text), false, text);
	}
});

void test('tidies pasted markdown', () => {
	assert.equal(
		tidyPasted('\n\na\u00a0b\u200b  \r\n\r\n\r\n\r\nc\t \n'),
		'a b\n\nc',
	);
});

void test('fixes doubled bold and a highlight that came through as markers', () => {
	assert.equal(
		tidyPasted('A **==**key phrase here**==**, then **bold**.'),
		'A **key phrase here**, then **bold**.',
	);
	assert.equal(
		tidyPasted('|****Basic (`NROM`)****|**40 KB**|'),
		'|**Basic (`NROM`)**|**40 KB**|',
	);
	// Ordinary text with asterisks is left alone.
	assert.equal(tidyPasted('2 * 3 * 4 and **bold**'), '2 * 3 * 4 and **bold**');
});

void test('moves a space out of the start of bold text', () => {
	assert.equal(
		tidyPasted('Intro:\n\n** *White Noise* is partly about fear.**'),
		'Intro:\n\n***White Noise* is partly about fear.**',
	);
	assert.equal(tidyPasted('He said ** really** loudly'), 'He said **really** loudly');
	// Not bold at all, so left alone.
	assert.equal(tidyPasted('2 ** 3 and 4 ** 5'), '2 ** 3 and 4 ** 5');
	assert.equal(tidyPasted('a **bold** and ** not closed'), 'a **bold** and ** not closed');
});
