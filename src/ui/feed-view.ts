import { ItemView, WorkspaceLeaf } from 'obsidian';
import type { EntryStore } from '../entries/entry-store';
import { FeedList } from './feed-list';

export const FEED_VIEW_TYPE = 'micro-journal-feed';

export class FeedView extends ItemView {
	/** The paged cards, replaced on each refresh. */
	private list?: FeedList;

	constructor(
		leaf: WorkspaceLeaf,
		private store: EntryStore,
		private getPageSize: () => number,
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
		// A view restored at startup can open before the vault has finished loading.
		this.app.workspace.onLayoutReady(() => this.refresh());
	}

	async onClose() {
		this.clear();
	}

	/** Reads the feed folder again and starts over from the newest entry. */
	refresh() {
		this.clear();
		const entries = this.store.list();
		if (entries.length === 0) {
			this.contentEl.createEl('p', {
				text: `No entries in "${this.store.folder}" yet.`,
			});
			return;
		}
		this.list = this.addChild(
			new FeedList(this.app, this.contentEl, entries, this.getPageSize(), () =>
				this.refresh(),
			),
		);
	}

	/** Removes the cards and unloads whatever their markdown created. */
	private clear() {
		if (this.list) this.removeChild(this.list);
		this.list = undefined;
		this.contentEl.empty();
	}
}
