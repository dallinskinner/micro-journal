// Pure functions with no Obsidian imports, so they can be tested in Node.

/** Image types Obsidian can display, by MIME type. */
const EXTENSIONS: Record<string, string> = {
	'image/jpeg': 'jpg',
	'image/png': 'png',
	'image/gif': 'gif',
	'image/webp': 'webp',
	'image/avif': 'avif',
	'image/bmp': 'bmp',
};

/** For the file picker. Naming the types makes iOS convert HEIC photos to JPEG. */
export const ACCEPTED_IMAGES = Object.keys(EXTENSIONS).join(',');

/** The extension to save an image with, or null if it can't be displayed. */
export function imageExtension(mimeType: string, filename: string): string | null {
	const byType = EXTENSIONS[mimeType.toLowerCase()];
	if (byType) return byType;
	if (mimeType) return null;
	// Some systems give no type, so go by the name.
	const extension = /\.([a-z0-9]+)$/i.exec(filename)?.[1]?.toLowerCase() ?? '';
	const known = extension === 'jpeg' ? 'jpg' : extension;
	return Object.values(EXTENSIONS).includes(known) ? known : null;
}

const startsWith = (bytes: Uint8Array, text: string, offset = 0) =>
	Array.from(text).every((character, index) => bytes[offset + index] === character.charCodeAt(0));

/**
 * What an image really is, from its first bytes, whatever its name or reported
 * type says. A pasted image can claim to be a PNG while holding a JPEG. Returns
 * null for anything not recognised, and `heic` for the iPhone format, which
 * Obsidian can't show.
 */
export function sniffImageExtension(bytes: Uint8Array): string | null {
	if (startsWith(bytes, 'GIF87a') || startsWith(bytes, 'GIF89a')) return 'gif';
	if (bytes[0] === 0x89 && startsWith(bytes, 'PNG\r\n\x1a\n', 1)) return 'png';
	if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
	if (startsWith(bytes, 'RIFF') && startsWith(bytes, 'WEBP', 8)) return 'webp';
	if (startsWith(bytes, 'BM')) return 'bmp';
	if (startsWith(bytes, 'ftyp', 4)) {
		const brand = String.fromCharCode(...bytes.slice(8, 12));
		if (brand === 'avif' || brand === 'avis') return 'avif';
		if (/^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(brand)) return 'heic';
	}
	return null;
}

/**
 * The extension to save an image with: what its contents say, else what its
 * reported type or name say. Null if it can't be displayed.
 */
export function detectImageExtension(
	bytes: Uint8Array,
	mimeType: string,
	filename: string,
): string | null {
	const sniffed = sniffImageExtension(bytes);
	if (sniffed) return isImageExtension(sniffed) ? sniffed : null;
	return imageExtension(mimeType, filename);
}

export function isImageExtension(extension: string): boolean {
	const lower = extension.toLowerCase();
	return lower === 'jpeg' || lower === 'svg' || Object.values(EXTENSIONS).includes(lower);
}
