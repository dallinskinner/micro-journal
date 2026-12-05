// Pure functions with no Obsidian imports, so they can be tested in Node.

/** The normalised form of a web address, or null unless it is `http` or `https`. */
export function parseHttpUrl(value: unknown): string | null {
	if (typeof value !== 'string' || !/^https?:\/\/[^/\s]/i.test(value.trim())) {
		return null;
	}
	try {
		return new URL(value.trim()).href;
	} catch {
		return null;
	}
}

/** The target of a `[[link]]` property value, without any alias. */
export function parseWikiLink(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const match = /^!?\[\[([^\]|]+)(?:\|[^\]]*)?\]\]$/.exec(value.trim());
	return match?.[1]?.trim() || null;
}
