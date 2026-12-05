import { setIcon } from 'obsidian';
import type { EntryLink } from '../types';

/** The linked page, shown at the top of a link entry's card. */
export function addLinkBlock(parent: HTMLElement, link: EntryLink) {
	const anchor = parent.createEl('a', {
		cls: 'micro-journal-link external-link',
		href: link.url,
		attr: { target: '_blank', rel: 'noopener' },
	});
	const text = anchor.createDiv();
	text.createDiv({ cls: 'micro-journal-link-title', text: link.title ?? link.url });
	text.createDiv({ cls: 'micro-journal-link-host', text: new URL(link.url).host });
	setIcon(anchor.createDiv({ cls: 'micro-journal-link-icon' }), 'external-link');
}
