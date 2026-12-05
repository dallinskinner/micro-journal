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

export function isImageExtension(extension: string): boolean {
	const lower = extension.toLowerCase();
	return lower === 'jpeg' || lower === 'svg' || Object.values(EXTENSIONS).includes(lower);
}
