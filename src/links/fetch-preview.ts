import { requestUrl, RequestUrlResponse } from 'obsidian';
import { MetaTag, PageMetadata, readMetadata } from './open-graph';

const TIMEOUT_MS = 10_000;
/** Metadata is near the top of a page, so the rest of a huge one isn't parsed. */
const MAX_HTML_LENGTH = 2_000_000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
// SVG is left out because it can carry scripts.
const IMAGE_EXTENSIONS: Record<string, string> = {
	'image/jpeg': 'jpg',
	'image/png': 'png',
	'image/gif': 'gif',
	'image/webp': 'webp',
	'image/avif': 'avif',
};

export interface PreviewImage {
	data: ArrayBuffer;
	mimeType: string;
	extension: string;
}

/**
 * Requests a URL, giving up after a while. `requestUrl` can't be cancelled, so
 * the download itself may carry on in the background.
 */
async function get(url: string, accept: string): Promise<RequestUrlResponse> {
	let timer = 0;
	const timeout = new Promise<never>((_, reject) => {
		timer = window.setTimeout(() => reject(new Error('Timed out')), TIMEOUT_MS);
	});
	try {
		const response = await Promise.race([
			requestUrl({ url, headers: { Accept: accept }, throw: false }),
			timeout,
		]);
		if (response.status < 200 || response.status >= 300) {
			throw new Error(`The site answered with status ${response.status}`);
		}
		return response;
	} finally {
		window.clearTimeout(timer);
	}
}

function contentType(response: RequestUrlResponse): string {
	const header = Object.entries(response.headers).find(
		([name]) => name.toLowerCase() === 'content-type',
	);
	return header?.[1].split(';')[0]?.trim().toLowerCase() ?? '';
}

/** Reads a page's title, description, site name and image address. */
export async function fetchMetadata(url: string): Promise<PageMetadata> {
	const response = await get(url, 'text/html,application/xhtml+xml');
	const type = contentType(response);
	if (type && !type.includes('html')) throw new Error(`Not a web page: ${type}`);
	// A parsed document is inert: nothing in it runs or loads.
	const page = new DOMParser().parseFromString(
		response.text.slice(0, MAX_HTML_LENGTH),
		'text/html',
	);
	const tags: MetaTag[] = Array.from(page.querySelectorAll('meta'), (meta) => ({
		key: meta.getAttribute('property') ?? meta.getAttribute('name') ?? '',
		content: meta.getAttribute('content') ?? '',
	}));
	return readMetadata(tags, page.title, url);
}

export async function fetchImage(url: string): Promise<PreviewImage> {
	const response = await get(url, Object.keys(IMAGE_EXTENSIONS).join(','));
	const mimeType = contentType(response);
	const extension = IMAGE_EXTENSIONS[mimeType];
	if (!extension) throw new Error(`Unsupported image type: ${mimeType}`);
	if (response.arrayBuffer.byteLength > MAX_IMAGE_BYTES) {
		throw new Error('The image is too large');
	}
	return { data: response.arrayBuffer, mimeType, extension };
}
