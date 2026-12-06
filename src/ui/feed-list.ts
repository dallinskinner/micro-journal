import { App, Component, TFile } from 'obsidian';
import type { EntryStore } from '../entries/entry-store';
import { nextPage, shownEntries } from '../entries/format';
import type { Entry, EntrySortKey } from '../types';
import { EntryCard } from './entry-card';
import type { FeedViewOptions } from './feed-view';
import { keepScrollPosition } from './keep-scroll-position';

/** How far below the visible area the next page starts loading. */
const PRELOAD_MARGIN = '600px';

/** The cards in the feed, loaded a page at a time and kept up to date. */
export class FeedList extends Component {
	private listEl!: HTMLElement;
	private emptyEl!: HTMLElement;
	private emptyTextEl!: HTMLElement;
	private sentinelEl!: HTMLElement;
	private observer?: IntersectionObserver;
	private cards = new Map<TFile, EntryCard>();
	/** Entries the user has opened up in full, kept while the feed is open. */
	private expanded = new Set<TFile>();
	/** The end of what has been loaded. The next page starts after it. */
	private last?: EntrySortKey;
	/** Loading and updating both change the cards, so they take turns. */
	private queue: Promise<void> = Promise.resolve();
	private pagePending = false;
	private isUnloaded = false;

	constructor(
		private app: App,
		private scrollEl: HTMLElement,
		private store: EntryStore,
		private options: FeedViewOptions,
	) {
		super();
	}

	onload() {
		this.emptyEl = this.scrollEl.createDiv({ cls: 'micro-journal-empty' });
		this.emptyTextEl = this.emptyEl.createEl('p');
		const button = this.emptyEl.createEl('button', {
			cls: 'mod-cta',
			text: 'New entry',
		});
		this.registerDomEvent(button, 'click', () => this.options.compose());
		this.emptyEl.hide();
		this.listEl = this.scrollEl.createDiv({ cls: 'micro-journal-feed' });
		this.sentinelEl = this.scrollEl.createDiv({ cls: 'micro-journal-sentinel' });
		this.createObserver();
		this.register(() => this.observer?.disconnect());
		// An observer belongs to one window, so moving to a popout needs a new one.
		this.register(
			this.scrollEl.onWindowMigrated(() => {
				this.createObserver();
				this.watchSentinel();
			}),
		);
		this.showEmptyMessage(this.store.list());
		this.loadPage();
	}

	private createObserver() {
		this.observer?.disconnect();
		const win = this.scrollEl.win as typeof window;
		this.observer = new win.IntersectionObserver(
			(records) => {
				if (records.some((record) => record.isIntersecting)) this.loadPage();
			},
			{ root: this.scrollEl, rootMargin: `0px 0px ${PRELOAD_MARGIN} 0px` },
		);
	}

	onunload() {
		this.isUnloaded = true;
		this.emptyEl.remove();
		this.listEl.remove();
		this.sentinelEl.remove();
	}

	/** Brings the cards in line with the vault. `changed` notes are redrawn. */
	update(changed: Set<TFile>) {
		this.enqueue(() => this.applyChanges(changed));
	}

	private enqueue(task: () => Promise<void>) {
		this.queue = this.queue
			.then(() => (this.isUnloaded ? undefined : task()))
			.catch((error) => console.error('Micro Journal: could not update the feed', error));
	}

	private loadPage() {
		if (this.pagePending) return;
		this.pagePending = true;
		let loaded = false;
		this.enqueue(async () => {
			const page = nextPage(this.store.list(), this.last, this.options.pageSize());
			this.last = page[page.length - 1] ?? this.last;
			const added = page
				.filter((entry) => !this.cards.has(entry.file))
				.map((entry) => {
					const card = this.createCard(entry);
					this.cards.set(entry.file, card);
					this.listEl.appendChild(card.containerEl);
					return card;
				});
			// Cards have their real height only once their markdown has rendered.
			await Promise.all(added.map((card) => card.rendered));
			loaded = page.length > 0;
		});
		this.enqueue(async () => {
			this.pagePending = false;
			if (loaded) this.watchSentinel();
		});
	}

	private async applyChanges(changed: Set<TFile>) {
		const entries = this.store.list();
		const shown = this.last
			? shownEntries(entries, this.last, this.cards.size + this.options.pageSize())
			: [];
		this.last = shown[shown.length - 1] ?? this.last;

		// Render new and edited cards before showing them, so nothing collapses.
		const fresh = new Map<TFile, EntryCard>();
		for (const entry of shown) {
			if (changed.has(entry.file) || !this.cards.has(entry.file)) {
				fresh.set(entry.file, this.createCard(entry));
			}
		}
		await Promise.all([...fresh.values()].map((card) => card.rendered));
		if (this.isUnloaded) return;

		const keep = new Set(shown.map((entry) => entry.file));
		keepScrollPosition(this.scrollEl, this.cards, keep, () => {
			for (const [file, card] of this.cards) {
				if (!keep.has(file) || fresh.has(file)) this.removeCard(file, card);
			}
			for (const [file, card] of fresh) this.cards.set(file, card);
			shown.forEach((entry, index) => {
				const element = this.cards.get(entry.file)?.containerEl;
				const current = this.listEl.children[index] ?? null;
				if (element && element !== current) {
					this.listEl.insertBefore(element, current);
				}
			});
			this.showEmptyMessage(entries);
		});
		this.watchSentinel();
	}

	/** A card that has started rendering but isn't in the page yet. */
	private createCard(entry: Entry): EntryCard {
		const element = this.listEl.createEl('article');
		element.detach();
		return this.addChild(
			new EntryCard(element, this.app, entry, {
				previewLines: this.options.previewLines(),
				expanded: this.expanded.has(entry.file),
				onToggle: (expanded) => {
					if (expanded) this.expanded.add(entry.file);
					else this.expanded.delete(entry.file);
				},
			}),
		);
	}

	private removeCard(file: TFile, card: EntryCard) {
		this.cards.delete(file);
		this.removeChild(card);
		card.containerEl.remove();
	}

	private showEmptyMessage(entries: Entry[]) {
		this.emptyTextEl.setText(`No entries in "${this.store.folder}" yet.`);
		this.emptyEl.toggle(entries.length === 0);
	}

	/** Observing again reports the sentinel's position even if it hasn't changed. */
	private watchSentinel() {
		if (this.isUnloaded) return;
		this.observer?.unobserve(this.sentinelEl);
		this.observer?.observe(this.sentinelEl);
	}
}
