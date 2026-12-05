import type { FrontMatterCache, TFile } from 'obsidian';
import { parseHttpUrl } from '../links/url';
import type { Entry, EntryLink } from '../types';
import { normalizeTags, parsePostType, resolveCreated } from './format';

function parseLink(frontmatter: FrontMatterCache | undefined): EntryLink | undefined {
	const url = parseHttpUrl(frontmatter?.url);
	if (!url) return undefined;
	const title: unknown = frontmatter?.title;
	return { url, title: (typeof title === 'string' && title.trim()) || undefined };
}

/** Describes a note as a feed entry. Missing or invalid properties get fallbacks. */
export function parseEntry(
	file: TFile,
	frontmatter: FrontMatterCache | undefined,
): Entry {
	const type = parsePostType(frontmatter?.type);
	return {
		file,
		basename: file.basename,
		type,
		link: type === 'link' ? parseLink(frontmatter) : undefined,
		created: resolveCreated(frontmatter?.created, file.basename, file.stat.ctime),
		tags: normalizeTags(frontmatter?.tags),
	};
}
