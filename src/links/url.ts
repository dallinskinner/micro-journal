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
