import { App, getLinkpath, TFile } from 'obsidian';
import { parseWikiLink } from '../links/url';
import { isImageExtension } from '../photos/image-types';

function resolve(app: App, link: string, sourcePath: string): TFile | null {
	return app.metadataCache.getFirstLinkpathDest(getLinkpath(link), sourcePath);
}

/** Images an entry embeds, and the preview image of a link entry. */
function entryImages(app: App, entry: TFile): Set<TFile> {
	const cache = app.metadataCache.getFileCache(entry);
	const links = (cache?.embeds ?? []).map((embed) => embed.link);
	const preview = parseWikiLink(cache?.frontmatter?.image);
	if (preview) links.push(preview);
	const images = new Set<TFile>();
	for (const link of links) {
		const file = resolve(app, link, entry.path);
		if (file && isImageExtension(file.extension)) images.add(file);
	}
	return images;
}

/** The entry's images that no other note or canvas refers to. */
export async function findUnusedImages(app: App, entry: TFile): Promise<TFile[]> {
	const unused = entryImages(app, entry);
	if (unused.size === 0) return [];
	const { metadataCache, vault } = app;
	for (const note of vault.getMarkdownFiles()) {
		if (note.path === entry.path) continue;
		const targets = metadataCache.resolvedLinks[note.path] ?? {};
		const properties = metadataCache.getFileCache(note)?.frontmatterLinks ?? [];
		const fromProperties = new Set(
			properties.map((property) => resolve(app, property.link, note.path)),
		);
		for (const image of unused) {
			if (targets[image.path] || fromProperties.has(image)) unused.delete(image);
		}
	}
	for (const canvas of vault.getFiles().filter((file) => file.extension === 'canvas')) {
		const text = await vault.cachedRead(canvas);
		// Erring towards keeping: a mention of the filename counts as a use.
		for (const image of unused) {
			if (text.includes(image.name)) unused.delete(image);
		}
	}
	return [...unused];
}
