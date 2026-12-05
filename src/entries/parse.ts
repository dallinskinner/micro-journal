import type { FrontMatterCache, TFile } from 'obsidian';
import type { Entry } from '../types';
import { normalizeTags, parsePostType, resolveCreated } from './format';

/** Describes a note as a feed entry. Missing or invalid properties get fallbacks. */
export function parseEntry(
	file: TFile,
	frontmatter: FrontMatterCache | undefined,
): Entry {
	return {
		file,
		basename: file.basename,
		type: parsePostType(frontmatter?.type),
		created: resolveCreated(frontmatter?.created, file.basename, file.stat.ctime),
		tags: normalizeTags(frontmatter?.tags),
	};
}
