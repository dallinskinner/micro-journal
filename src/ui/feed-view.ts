import { ItemView, WorkspaceLeaf } from 'obsidian';
import type { EntryStore } from '../entries/entry-store';
import { FeedList } from './feed-list';

export const FEED_VIEW_TYPE = 'micro-journal-feed';

export interface FeedViewOptions {
	pageSize: () => number;
	/** Lines of a long entry to show before folding the rest away. 0 means no folding. */
	previewLines: () => number;
	/** Opens the compose window. */
	compose: () => void;
}

export class FeedView extends ItemView {
	/** The cards, replaced when a different feed folder is chosen. */
	private list?: FeedList;
	private isClosed = false;

	constructor(
		leaf: WorkspaceLeaf,
		private store: EntryStore,
		private options: FeedViewOptions,
	) {
		super(leaf);
	}

	getViewType(): string {
		return FEED_VIEW_TYPE;
	}

	getDisplayText(): string {
		return 'Feed';
	}

	getIcon(): string {
		return 'newspaper';
	}

	async onOpen() {
		this.isClosed = false;
		this.contentEl.addClass('micro-journal-feed-view');
		this.addAction('square-pen', 'New entry', () => this.options.compose());
		// A view restored at startup can open before the vault has finished loading.
		this.app.workspace.onLayoutReady(() => {
			if (this.isClosed) return;
			this.register(
				this.store.subscribe(({ changed, folderChanged }) => {
					if (folderChanged) this.reset();
					else this.list?.update(changed);
				}),
			);
			this.reset();
		});
	}

	async onClose() {
		this.isClosed = true;
		this.clear();
	}

	/** Starts over from the newest entry. */
	private reset() {
		this.clear();
		this.list = this.addChild(
			new FeedList(this.app, this.contentEl, this.store, this.options),
		);
	}

	/** Removes the cards and unloads whatever their markdown created. */
	private clear() {
		if (this.list) this.removeChild(this.list);
		this.list = undefined;
		this.contentEl.empty();
	}
}
