import { ItemView, WorkspaceLeaf } from 'obsidian';
import type { EntryStore } from '../entries/entry-store';

export const FEED_VIEW_TYPE = 'micro-journal-feed';

export class FeedView extends ItemView {
	constructor(
		leaf: WorkspaceLeaf,
		private store: EntryStore,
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
		this.contentEl.empty();
	}

	/** Reads the feed folder again and redraws the list. */
	refresh() {
		const { contentEl } = this;
		contentEl.empty();
		const entries = this.store.list();
		if (entries.length === 0) {
			contentEl.createEl('p', { text: `No entries in "${this.store.folder}" yet.` });
			return;
		}
		const list = contentEl.createEl('ul');
		for (const entry of entries) {
			list.createEl('li', { text: `${entry.basename} (${entry.type})` });
		}
	}
}
