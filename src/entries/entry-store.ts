import { App, normalizePath, TFile } from 'obsidian';
import type { Entry } from '../types';
import { compareEntries } from './format';
import { parseEntry } from './parse';

/** Reads the entries in the feed folder. */
export class EntryStore {
	constructor(
		private app: App,
		private getFolder: () => string,
	) {}

	/** Path of the folder the entries are read from. */
	get folder(): string {
		return normalizePath(this.getFolder());
	}

	/** Entries newest first. Only notes directly in the feed folder count. */
	list(): Entry[] {
		const children = this.app.vault.getFolderByPath(this.folder)?.children ?? [];
		return children
			.filter(
				(child): child is TFile =>
					child instanceof TFile && child.extension === 'md',
			)
			.map((file) =>
				parseEntry(file, this.app.metadataCache.getFileCache(file)?.frontmatter),
			)
			.sort(compareEntries);
	}
}
