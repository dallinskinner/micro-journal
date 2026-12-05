import type { TFile } from 'obsidian';
import type { EntryCard } from './entry-card';

/**
 * Runs `change` while holding the first visible card, among those staying, at
 * the same place on screen. At the very top nothing is held, so new entries
 * come into view.
 */
export function keepScrollPosition(
	scrollEl: HTMLElement,
	cards: Map<TFile, EntryCard>,
	staying: Set<TFile>,
	change: () => void,
) {
	if (scrollEl.scrollTop <= 0) {
		change();
		return;
	}
	const viewTop = scrollEl.getBoundingClientRect().top;
	let anchor: { file: TFile; offset: number } | undefined;
	for (const [file, card] of cards) {
		if (!staying.has(file)) continue;
		const box = card.containerEl.getBoundingClientRect();
		const offset = box.top - viewTop;
		if (box.bottom > viewTop && (!anchor || offset < anchor.offset)) {
			anchor = { file, offset };
		}
	}
	// Stop the browser from also adjusting the position.
	scrollEl.addClass('micro-journal-updating');
	change();
	const element = anchor && cards.get(anchor.file)?.containerEl;
	if (anchor && element) {
		scrollEl.scrollTop +=
			element.getBoundingClientRect().top - viewTop - anchor.offset;
	}
	scrollEl.win.requestAnimationFrame(() =>
		scrollEl.removeClass('micro-journal-updating'),
	);
}
