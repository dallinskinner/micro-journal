import type { FrontMatterCache, TFile } from 'obsidian';
import { parseHttpUrl } from '../links/url';
import type { Entry, EntryLink, Signature } from '../types';
import { normalizeTags, parsePhotoLayout, parsePostType, resolveCreated } from './format';

function parseLink(frontmatter: FrontMatterCache | undefined): EntryLink | undefined {
	const url = parseHttpUrl(frontmatter?.url);
	if (!url) return undefined;
	const text = (value: unknown) =>
		(typeof value === 'string' && value.trim()) || undefined;
	return {
		url,
		title: text(frontmatter?.title),
		description: text(frontmatter?.description),
		site: text(frontmatter?.site),
		image: text(frontmatter?.image),
	};
}

function parseSignature(frontmatter: FrontMatterCache | undefined): Signature | undefined {
	const text = (value: unknown) =>
		(typeof value === 'string' && value.trim()) || undefined;
	const name = text(frontmatter?.signature);
	const avatar = text(frontmatter?.avatar);
	return name || avatar ? { name, avatar } : undefined;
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
		signature: parseSignature(frontmatter),
		layout: parsePhotoLayout(frontmatter?.layout),
		created: resolveCreated(frontmatter?.created, file.basename, file.stat.ctime),
		tags: normalizeTags(frontmatter?.tags),
	};
}
