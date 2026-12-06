import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildConversationBody, hasMessages } from '../src/conversation/format.ts';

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
