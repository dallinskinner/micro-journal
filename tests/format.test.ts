import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	affectsFeed,
	availableName,
	buildNote,
	parsePhotoLayout,
	compareEntries,
	formatCreated,
	formatFileStamp,
	nextPage,
	normalizeTags,
	parseCreated,
	parseFileStamp,
	parsePostType,
	resolveCreated,
	shownEntries,
} from '../src/entries/format.ts';

const date = new Date(2026, 11, 5, 4, 8, 9);

void test('formats local time for filenames and properties', () => {
	assert.equal(formatFileStamp(date), '2026-12-05-040809');
	assert.equal(formatCreated(date), '2026-12-05T04:08:09');
});

void test('parses filename timestamps, with or without a suffix', () => {
	assert.equal(parseFileStamp('2026-12-05-040809'), date.getTime());
	assert.equal(parseFileStamp('2026-12-05-040809-12'), date.getTime());
	assert.equal(parseFileStamp('Shopping list'), null);
	assert.equal(parseFileStamp('2026-02-30-040809'), null);
	assert.equal(parseFileStamp('2026-12-05-246000'), null);
});

void test('parses the created property', () => {
	assert.equal(parseCreated('2026-12-05T04:08:09'), date.getTime());
	assert.equal(parseCreated('2026-12-05 04:08:09'), date.getTime());
	assert.equal(parseCreated('2026-12-05'), new Date(2026, 11, 5).getTime());
	assert.equal(parseCreated('2026-12-05T04:08:09Z'), Date.UTC(2026, 11, 5, 4, 8, 9));
	assert.equal(parseCreated('2026-12-05T04:08:09-07:00'), Date.UTC(2026, 11, 5, 11, 8, 9));
	assert.equal(parseCreated('2026-13-01'), null);
	assert.equal(parseCreated('yesterday'), null);
	assert.equal(parseCreated(undefined), null);
});

void test('falls back from property to filename to file time', () => {
	const name = '2026-12-05-040809';
	assert.equal(resolveCreated('2020-01-01', name, 5), new Date(2020, 0, 1).getTime());
	assert.equal(resolveCreated('bad', name, 5), date.getTime());
	assert.equal(resolveCreated(null, 'Note', 5), 5);
});

void test('sorts newest first, then by suffix', () => {
	const entries = [
		{ created: 1, basename: 'old' },
		{ created: 2, basename: 'x-2' },
		{ created: 2, basename: 'x' },
		{ created: 2, basename: 'x-10' },
	];
	assert.deepEqual(
		entries.sort(compareEntries).map((entry) => entry.basename),
		['x-10', 'x-2', 'x', 'old'],
	);
});

void test('adds a suffix when a name is taken', () => {
	const taken = new Set(['a', 'a-2']);
	assert.equal(availableName('b', (name) => taken.has(name)), 'b');
	assert.equal(availableName('a', (name) => taken.has(name)), 'a-3');
});

void test('treats unknown types as text', () => {
	assert.equal(parsePostType('photo'), 'photo');
	assert.equal(parsePostType('link'), 'link');
	assert.equal(parsePostType('conversation'), 'conversation');
	assert.equal(parsePostType('video'), 'text');
	assert.equal(parsePostType(undefined), 'text');
});

void test('normalizes tags', () => {
	assert.deepEqual(normalizeTags('#reading, Books  books/sci-fi'), ['reading', 'Books', 'books/sci-fi']);
	assert.deepEqual(normalizeTags(['#a', 'A', 2026, '2026', 'y2026', 'café!', '/']), ['a', 'y2026', 'café']);
	assert.deepEqual(normalizeTags(null), []);
});

void test('builds a text note', () => {
	assert.equal(
		buildNote({ type: 'text', created: date, tags: [], body: '\n\n    code\n\n' }),
		'---\ntype: text\ncreated: 2026-12-05T04:08:09\ntags: []\n---\n    code\n',
	);
});

void test('writes the signature after the tags', () => {
	assert.equal(
		buildNote({
			type: 'text',
			created: date,
			tags: [],
			body: 'Hi',
			signature: { name: 'Past "me"', avatar: '[[avatar-1.jpg]]' },
		}),
		'---\ntype: text\ncreated: 2026-12-05T04:08:09\ntags: []\nsignature: "Past \\"me\\""\navatar: "[[avatar-1.jpg]]"\n---\nHi\n',
	);
});

void test('builds a link note and quotes unsafe values', () => {
	assert.equal(
		buildNote({
			type: 'link',
			created: date,
			tags: ['true'],
			body: '',
			link: { url: 'https://example.com', title: 'A: "B"\n---', site: '' },
		}),
		'---\ntype: link\ncreated: 2026-12-05T04:08:09\ntags:\n  - "true"\nurl: "https://example.com"\ntitle: "A: \\"B\\"\\n---"\n---\n',
	);
});

void test('pages through entries without repeats or gaps', () => {
	const make = (created: number) => ({ created, basename: String(created) });
	const entries = [5, 4, 3, 2, 1].map(make);
	const created = (page: { created: number }[]) => page.map((entry) => entry.created);
	assert.deepEqual(created(nextPage(entries, undefined, 2)), [5, 4]);
	assert.deepEqual(created(nextPage(entries, make(4), 2)), [3, 2]);
	assert.deepEqual(created(nextPage(entries, make(2), 2)), [1]);
	assert.deepEqual(created(nextPage(entries, make(1), 2)), []);
	// The last rendered entry was deleted, and a newer one was added.
	const changed = [6, 5, 3, 2, 1].map(make);
	assert.deepEqual(created(nextPage(changed, make(4), 2)), [3, 2]);
});

void test('keeps what was loaded, plus newer entries, up to a limit', () => {
	const make = (created: number) => ({ created, basename: String(created) });
	const entries = [6, 5, 4, 3, 2].map(make);
	const created = (shown: { created: number }[]) => shown.map((entry) => entry.created);
	assert.deepEqual(created(shownEntries(entries, make(4), 10)), [6, 5, 4]);
	assert.deepEqual(created(shownEntries(entries, make(2), 3)), [6, 5, 4]);
	assert.deepEqual(created(shownEntries(entries, make(7), 3)), []);
});

void test('tells which changes can affect the feed', () => {
	assert.equal(affectsFeed('Feed/a.md', false, 'Feed'), true);
	assert.equal(affectsFeed('Feed/sub/a.md', false, 'Feed'), false);
	assert.equal(affectsFeed('a.md', false, 'Feed'), false);
	assert.equal(affectsFeed('Feed2/a.md', false, 'Feed'), false);
	assert.equal(affectsFeed('A/Feed', true, 'A/Feed'), true);
	assert.equal(affectsFeed('A', true, 'A/Feed'), true);
	assert.equal(affectsFeed('A/Fe', true, 'A/Feed'), false);
	assert.equal(affectsFeed('A/Feed/sub', true, 'A/Feed'), false);
});

void test('writes the model of a conversation after the signature', () => {
	assert.equal(
		buildNote({
			type: 'conversation',
			created: date,
			tags: [],
			body: '> [!me]\n> Hi',
			signature: { name: 'Me' },
			model: 'Claude',
		}),
		'---\ntype: conversation\ncreated: 2026-12-05T04:08:09\ntags: []\nsignature: "Me"\nmodel: "Claude"\n---\n> [!me]\n> Hi\n',
	);
});

void test('writes the layout of a photo entry only when it is not the default', () => {
	const date = new Date(2026, 11, 5, 4, 8, 9);
	assert.equal(
		buildNote({ type: 'photo', created: date, tags: [], body: '![[a.jpg]]', layout: 'single' }),
		'---\ntype: photo\ncreated: 2026-12-05T04:08:09\ntags: []\nlayout: single\n---\n![[a.jpg]]\n',
	);
	assert.equal(
		buildNote({ type: 'photo', created: date, tags: [], body: '![[a.jpg]]', layout: 'grid' }),
		'---\ntype: photo\ncreated: 2026-12-05T04:08:09\ntags: []\n---\n![[a.jpg]]\n',
	);
});

void test('a layout that is missing or unknown is a grid', () => {
	assert.equal(parsePhotoLayout('single'), 'single');
	assert.equal(parsePhotoLayout('grid'), 'grid');
	assert.equal(parsePhotoLayout(undefined), 'grid');
	assert.equal(parsePhotoLayout('banana'), 'grid');
	assert.equal(parsePhotoLayout(2), 'grid');
});
