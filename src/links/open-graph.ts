// Pure functions with no Obsidian imports, so they can be tested in Node.
import { parseHttpUrl } from './url.ts';

export interface PageMetadata {
	title?: string;
	description?: string;
	site?: string;
	imageUrl?: string;
}

/** A `<meta>` element's `property` or `name`, and its `content`. */
export interface MetaTag {
	key: string;
	content: string;
}

const MAX_TITLE = 300;
const MAX_DESCRIPTION = 500;
const MAX_SITE = 100;

function clean(text: string | undefined, maxLength: number): string | undefined {
	const line = text?.replace(/\s+/g, ' ').trim();
	if (!line) return undefined;
	const characters = Array.from(line);
	return characters.length > maxLength
		? `${characters.slice(0, maxLength - 1).join('')}…`
		: line;
}

/** An image address, resolved against the page, if it is `http` or `https`. */
function resolveImage(value: string | undefined, pageUrl: string): string | undefined {
	if (!value?.trim()) return undefined;
	try {
		return parseHttpUrl(new URL(value.trim(), pageUrl).href) ?? undefined;
	} catch {
		return undefined;
	}
}

/** Open Graph data, falling back to Twitter tags and ordinary HTML metadata. */
export function readMetadata(
	tags: MetaTag[],
	pageTitle: string,
	pageUrl: string,
): PageMetadata {
	const first = (...keys: string[]) => {
		for (const key of keys) {
			const tag = tags.find(
				(candidate) => candidate.key.toLowerCase() === key && candidate.content.trim(),
			);
			if (tag) return tag.content;
		}
		return undefined;
	};
	return {
		title: clean(first('og:title', 'twitter:title') ?? pageTitle, MAX_TITLE),
		description: clean(
			first('og:description', 'twitter:description', 'description'),
			MAX_DESCRIPTION,
		),
		site: clean(first('og:site_name'), MAX_SITE),
		imageUrl: resolveImage(
			first('og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image'),
			pageUrl,
		),
	};
}
