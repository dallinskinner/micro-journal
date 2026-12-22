// Pure functions with no Obsidian imports, so they can be tested in Node.
import type { EntrySortKey, NoteContent, PhotoLayout, PostType } from '../types';

function pad(value: number, length = 2): string {
	return String(value).padStart(length, '0');
}

function datePart(date: Date): string {
	return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local time as `YYYY-MM-DD-HHmmss`, used for filenames. */
export function formatFileStamp(date: Date): string {
	return `${datePart(date)}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

/** Local time as `YYYY-MM-DDTHH:mm:ss`, used for the `created` property. */
export function formatCreated(date: Date): string {
	return `${datePart(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** Local time from its parts, or null if they don't name a real moment. */
function toTime(parts: (string | undefined)[]): number | null {
	const [year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0] =
		parts.map((part) => Number(part ?? 0));
	const date = new Date(2000, 0, 1, hour, minute, second);
	date.setFullYear(year, month - 1, day);
	const isReal =
		date.getFullYear() === year &&
		date.getMonth() === month - 1 &&
		date.getDate() === day &&
		hour < 24 &&
		minute < 60 &&
		second < 60;
	return isReal ? date.getTime() : null;
}

export function parseFileStamp(basename: string): number | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})(\d{2})(?:-\d+)?$/.exec(
		basename,
	);
	return match ? toTime(match.slice(1)) : null;
}

/** Reads a `created` property. Values without a timezone are local time. */
export function parseCreated(value: unknown): number | null {
	if (typeof value !== 'string') return null;
	const match =
		/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/.exec(
			value.trim(),
		);
	if (!match) return null;
	const local = toTime(match.slice(1, 7));
	if (local === null || !match[7]) return local;
	const zoned = Date.parse(value.trim().replace(' ', 'T'));
	return Number.isNaN(zoned) ? null : zoned;
}

/** The `created` property, then the filename, then the file's creation time. */
export function resolveCreated(
	property: unknown,
	basename: string,
	ctime: number,
): number {
	return parseCreated(property) ?? parseFileStamp(basename) ?? ctime;
}

/** Sorts newest first. Entries from the same second sort by filename suffix. */
export function compareEntries(a: EntrySortKey, b: EntrySortKey): number {
	return (
		b.created - a.created ||
		b.basename.localeCompare(a.basename, 'en', { numeric: true })
	);
}

/** The first of `stamp`, `stamp-2`, `stamp-3`, ... that is not taken. */
export function availableName(
	stamp: string,
	isTaken: (name: string) => boolean,
): string {
	let name = stamp;
	for (let suffix = 2; isTaken(name); suffix++) {
		name = `${stamp}-${suffix}`;
	}
	return name;
}

/** Notes without a recognised type are shown as text. */
export function parsePostType(value: unknown): PostType {
	return value === 'photo' || value === 'link' || value === 'conversation' ? value : 'text';
}

/** Notes without a recognised layout show their pictures in a grid. */
export function parsePhotoLayout(value: unknown): PhotoLayout {
	return value === 'single' ? 'single' : 'grid';
}

/**
 * Cleans up tags typed by hand or read from frontmatter. Accepts a list or a
 * string separated by commas or spaces. Removes `#`, characters Obsidian does
 * not allow in tags, number-only tags and duplicates (ignoring case).
 */
export function normalizeTags(value: unknown): string[] {
	const items: unknown[] = Array.isArray(value)
		? value
		: typeof value === 'string'
			? [value]
			: [];
	const tags = new Map<string, string>();
	for (const item of items) {
		if (typeof item !== 'string') continue;
		for (const word of item.split(/[\s,]+/)) {
			const tag = word
				.replace(/[^\p{L}\p{M}\p{N}\p{Extended_Pictographic}_/-]/gu, '')
				.replace(/^\/+|\/+$/g, '');
			const key = tag.toLowerCase();
			if (/\D/.test(tag) && !tags.has(key)) tags.set(key, tag);
		}
	}
	return [...tags.values()];
}

/** A JSON string is also a valid double-quoted YAML string. */
function quote(value: string): string {
	return JSON.stringify(value);
}

/** The full text of a new entry note. */
export function buildNote(content: NoteContent): string {
	const lines = [
		'---',
		`type: ${content.type}`,
		`created: ${formatCreated(content.created)}`,
	];
	const tags = normalizeTags(content.tags);
	if (tags.length === 0) {
		lines.push('tags: []');
	} else {
		lines.push('tags:', ...tags.map((tag) => `  - ${quote(tag)}`));
	}
	if (content.signature?.name) lines.push(`signature: ${quote(content.signature.name)}`);
	if (content.signature?.avatar) lines.push(`avatar: ${quote(content.signature.avatar)}`);
	if (content.model) lines.push(`model: ${quote(content.model)}`);
	if (content.layout === 'single') lines.push('layout: single');
	if (content.link) {
		const { url, title, description, site, image } = content.link;
		for (const [key, value] of Object.entries({ url, title, description, site, image })) {
			if (value) lines.push(`${key}: ${quote(value)}`);
		}
	}
	lines.push('---', '');
	// Keep leading indentation, which is meaningful in markdown.
	const body = content.body.replace(/^(?:[ \t]*\r?\n)+/, '').trimEnd();
	return lines.join('\n') + (body ? `${body}\n` : '');
}

/**
 * Up to `size` entries that come after `last` in feed order. `entries` must
 * already be sorted. Continuing from an entry instead of a position means that
 * added or deleted entries don't cause repeats or gaps.
 */
export function nextPage<T extends EntrySortKey>(
	entries: T[],
	last: EntrySortKey | undefined,
	size: number,
): T[] {
	const start = last
		? entries.findIndex((entry) => compareEntries(last, entry) < 0)
		: 0;
	return start === -1 ? [] : entries.slice(start, start + size);
}

/**
 * The entries to keep on screen after the feed changes: everything down to
 * `last`, the end of what was loaded, but no more than `limit`. The limit stops
 * a large burst of new files from rendering all at once.
 */
export function shownEntries<T extends EntrySortKey>(
	entries: T[],
	last: EntrySortKey,
	limit: number,
): T[] {
	return entries
		.filter((entry) => compareEntries(entry, last) <= 0)
		.slice(0, limit);
}

/**
 * Whether a change at `path` can change which notes are in the feed folder:
 * a file directly in it, or the folder itself or one of its parents.
 */
export function affectsFeed(
	path: string,
	isFolder: boolean,
	feedFolder: string,
): boolean {
	if (isFolder) return `${feedFolder}/`.startsWith(`${path}/`);
	return path.slice(0, Math.max(path.lastIndexOf('/'), 0)) === feedFolder;
}
