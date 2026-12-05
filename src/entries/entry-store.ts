import {
	App,
	Component,
	debounce,
	normalizePath,
	TAbstractFile,
	TFile,
	TFolder,
} from 'obsidian';
import type { Entry } from '../types';
import { affectsFeed, compareEntries } from './format';
import { parseEntry } from './parse';

/** How long changes are collected before the feed is told about them. */
const BATCH_MS = 200;

export interface FeedChange {
	/** Notes that were added, edited or renamed. */
	changed: Set<TFile>;
	/** True when a different feed folder was chosen. */
	folderChanged: boolean;
}

/** Reads the entries in the feed folder and reports changes to them. */
export class EntryStore extends Component {
	private listeners = new Set<(change: FeedChange) => void>();
	private changed = new Set<TFile>();
	private folderChanged = false;
	private knownFolder = '';
	private isUnloaded = false;
	// Not reset by later calls, so a long stream of changes still shows up.
	private notify = debounce(() => this.emit(), BATCH_MS, false);

	constructor(
		private app: App,
		private getFolder: () => string,
	) {
		super();
	}

	/** Path of the folder the entries are read from. */
	get folder(): string {
		return normalizePath(this.getFolder());
	}

	onload() {
		this.isUnloaded = false;
		this.knownFolder = this.folder;
		this.register(() => this.notify.cancel());
		// Before the layout is ready, `create` fires for every existing file.
		this.app.workspace.onLayoutReady(() => this.watchVault());
	}

	onunload() {
		this.isUnloaded = true;
		this.listeners.clear();
	}

	/** Calls `listener` after the entries change. Returns a function that stops it. */
	subscribe(listener: (change: FeedChange) => void): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	/** Call after settings are saved, in case the feed folder is different. */
	settingsChanged() {
		if (this.folder === this.knownFolder) return;
		this.knownFolder = this.folder;
		this.folderChanged = true;
		this.notify();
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

	private watchVault() {
		if (this.isUnloaded) return;
		const { vault, metadataCache } = this.app;
		this.registerEvent(vault.on('create', (file) => this.track(file, file.path)));
		this.registerEvent(vault.on('delete', (file) => this.track(file, file.path)));
		this.registerEvent(
			vault.on('rename', (file, oldPath) => this.track(file, file.path, oldPath)),
		);
		// Fires after a note's content and properties have been read again.
		this.registerEvent(
			metadataCache.on('changed', (file) => this.track(file, file.path)),
		);
	}

	private track(file: TAbstractFile, ...paths: string[]) {
		const isFolder = file instanceof TFolder;
		if (!paths.some((path) => affectsFeed(path, isFolder, this.folder))) return;
		if (file instanceof TFile) this.changed.add(file);
		this.notify();
	}

	private emit() {
		const change = { changed: this.changed, folderChanged: this.folderChanged };
		this.changed = new Set();
		this.folderChanged = false;
		for (const listener of this.listeners) listener(change);
	}
}
