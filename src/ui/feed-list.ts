import { App, Component } from 'obsidian';
import { nextPage } from '../entries/format';
import type { Entry } from '../types';
import { EntryCard } from './entry-card';

/** How far below the visible area the next page starts loading. */
const PRELOAD_MARGIN = '600px';

/** The cards in the feed, loaded a page at a time while scrolling. */
export class FeedList extends Component {
	private listEl!: HTMLElement;
	private sentinelEl!: HTMLElement;
	private observer?: IntersectionObserver;
	private last?: Entry;
	private cardCount = 0;
	private loading = false;
	private isUnloaded = false;

	constructor(
		private app: App,
		private scrollEl: HTMLElement,
		private entries: Entry[],
		private pageSize: number,
		private onEmpty: () => void,
	) {
		super();
	}

	onload() {
		this.listEl = this.scrollEl.createDiv({ cls: 'micro-journal-feed' });
		this.sentinelEl = this.scrollEl.createDiv({ cls: 'micro-journal-sentinel' });
		this.observer = new IntersectionObserver(
			(records) => {
				if (records.some((record) => record.isIntersecting)) {
					void this.loadPage();
				}
			},
			{ root: this.scrollEl, rootMargin: `0px 0px ${PRELOAD_MARGIN} 0px` },
		);
		this.register(() => this.observer?.disconnect());
		void this.loadPage();
	}

	onunload() {
		this.isUnloaded = true;
		this.listEl.remove();
		this.sentinelEl.remove();
	}

	private async loadPage() {
		if (this.loading || this.isUnloaded) return;
		const page = nextPage(this.entries, this.last, this.pageSize);
		if (page.length === 0) return;
		this.loading = true;
		this.observer?.unobserve(this.sentinelEl);
		this.last = page[page.length - 1];
		const cards = page.map((entry) => this.addCard(entry));
		// Cards have their real height only once their markdown has rendered.
		await Promise.all(cards.map((card) => card.rendered));
		this.loading = false;
		this.watchSentinel();
	}

	/** Observing again reports the sentinel's position even if it hasn't changed. */
	private watchSentinel() {
		if (this.isUnloaded || this.loading) return;
		this.observer?.unobserve(this.sentinelEl);
		this.observer?.observe(this.sentinelEl);
	}

	private addCard(entry: Entry): EntryCard {
		this.cardCount++;
		return this.addChild(
			new EntryCard(this.listEl.createEl('article'), this.app, entry, (card) =>
				this.removeCard(card, entry),
			),
		);
	}

	private removeCard(card: EntryCard, entry: Entry) {
		this.removeChild(card);
		card.containerEl.remove();
		this.entries = this.entries.filter((other) => other !== entry);
		this.cardCount--;
		if (this.cardCount === 0 && this.entries.length === 0) {
			this.onEmpty();
		} else {
			this.watchSentinel();
		}
	}
}
