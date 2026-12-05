import { App, setIcon } from 'obsidian';
import { parseWikiLink } from '../links/url';
import type { EntryLink } from '../types';

/** The linked page, shown at the top of a link entry's card. */
export function addLinkBlock(
	app: App,
	parent: HTMLElement,
	link: EntryLink,
	sourcePath: string,
) {
	const anchor = parent.createEl('a', {
		cls: 'micro-journal-link external-link',
		href: link.url,
		attr: { target: '_blank', rel: 'noopener' },
	});

	// Only images in the vault are shown, so viewing the feed makes no requests.
	const target = parseWikiLink(link.image);
	const image = target && app.metadataCache.getFirstLinkpathDest(target, sourcePath);
	if (image) {
		anchor.createEl('img', {
			cls: 'micro-journal-link-image',
			attr: { src: app.vault.getResourcePath(image), alt: '' },
		});
	}

	const row = anchor.createDiv({ cls: 'micro-journal-link-row' });
	const text = row.createDiv();
	text.createDiv({ cls: 'micro-journal-link-title', text: link.title ?? link.url });
	if (link.description) {
		text.createDiv({ cls: 'micro-journal-link-description', text: link.description });
	}
	// The real host is always shown, whatever the site calls itself.
	const host = new URL(link.url).host;
	text.createDiv({
		cls: 'micro-journal-link-host',
		text: link.site ? `${link.site} · ${host}` : host,
	});
	setIcon(row.createDiv({ cls: 'micro-journal-link-icon' }), 'external-link');
}
