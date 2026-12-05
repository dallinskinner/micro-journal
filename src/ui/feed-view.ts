import { Component, ItemView, WorkspaceLeaf } from 'obsidian';
import type { EntryStore } from '../entries/entry-store';
import { EntryCard } from './entry-card';

export const FEED_VIEW_TYPE = 'micro-journal-feed';

export class FeedView extends ItemView {
	/** Parent of the rendered cards, replaced on each refresh. */
	private cards?: Component;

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
		this.clear();
	}

	/** Reads the feed folder again and redraws the cards. */
	refresh() {
		this.clear();
		const entries = this.store.list();
		if (entries.length === 0) {
			this.contentEl.createEl('p', {
				text: `No entries in "${this.store.folder}" yet.`,
			});
			return;
		}
		const feed = this.contentEl.createDiv({ cls: 'micro-journal-feed' });
		const cards = (this.cards = this.addChild(new Component()));
		for (const entry of entries) {
			cards.addChild(
				new EntryCard(feed.createEl('article'), this.app, entry, (card) => {
					cards.removeChild(card);
					card.containerEl.remove();
					if (!feed.hasChildNodes()) this.refresh();
				}),
			);
		}
	}

	/** Removes the cards and unloads whatever their markdown created. */
	private clear() {
		if (this.cards) this.removeChild(this.cards);
		this.cards = undefined;
		this.contentEl.empty();
	}
}
