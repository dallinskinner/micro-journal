import {
	App,
	getFrontMatterInfo,
	Keymap,
	MarkdownRenderChild,
	MarkdownRenderer,
	Menu,
	Notice,
	setIcon,
	TFile,
} from 'obsidian';
import { findUnusedImages } from '../entries/attachments';
import { formatCreated } from '../entries/format';
import { splitLeadingEmbeds } from '../photos/photo-body';
import { addSignature, avatarSource } from '../signature/signature';
import type { Entry } from '../types';
import { ConfirmDeleteModal } from './confirm-delete-modal';
import { addLinkBlock } from './link-block';
import { LightboxHandle, openLightbox } from './lightbox';
import { searchForTag } from './open-search';

export interface EntryCardOptions {
	/** Lines of a long text shown before the rest is folded away. 0 means never. */
	previewLines: number;
	/** Whether the card starts opened up in full. */
	expanded: boolean;
	/** Called when the reader opens or folds the text. */
	onToggle: (expanded: boolean) => void;
}

/** One entry in the feed. */
export class EntryCard extends MarkdownRenderChild {
	/** Settles when the card's markdown has been rendered, or has failed to. */
	rendered: Promise<void> = Promise.resolve();
	private isUnloaded = false;
	private lightbox?: LightboxHandle;

	constructor(
		containerEl: HTMLElement,
		private app: App,
		private entry: Entry,
		private options: EntryCardOptions,
	) {
		super(containerEl);
	}

	onload() {
		const card = this.containerEl;
		card.addClass('micro-journal-card');

		const header = card.createDiv({ cls: 'micro-journal-card-header' });
		const { signature } = this.entry;
		addSignature(
			header,
			signature?.name,
			avatarSource(this.app, signature?.avatar, this.entry.file.path),
		);
		this.addMenuButton(header);

		if (this.entry.link) addLinkBlock(this.app, card, this.entry.link, this.entry.file.path);

		const body = card.createDiv({
			cls: 'micro-journal-card-body markdown-rendered',
		});

		if (this.entry.tags.length > 0) {
			const tags = card.createDiv({ cls: 'micro-journal-card-tags' });
			for (const tag of this.entry.tags) {
				tags.createEl('a', { cls: 'tag', text: `#${tag}`, href: `#${tag}` });
			}
		}

		card.createEl('time', {
			cls: 'micro-journal-card-date',
			text: new Date(this.entry.created).toLocaleDateString(undefined, {
				dateStyle: 'medium',
			}),
			attr: { datetime: formatCreated(new Date(this.entry.created)) },
		});

		this.registerDomEvent(card, 'click', (event) => this.handleLink(event));
		this.rendered = this.renderBody(body);
	}

	onunload() {
		this.isUnloaded = true;
		this.lightbox?.close();
	}

	/** The button at the end of the header that opens the entry's menu. */
	private addMenuButton(parent: HTMLElement) {
		const button = parent.createEl('button', {
			cls: 'clickable-icon micro-journal-card-menu',
			attr: { 'aria-label': 'More options' },
		});
		setIcon(button, 'more-vertical');
		this.registerDomEvent(button, 'click', (event) => {
			new Menu()
				.addItem((item) =>
					item
						.setTitle('Open note')
						.setIcon('file-text')
						.onClick((click) => {
							const where = Keymap.isModEvent(click) || 'tab';
							void this.app.workspace.getLeaf(where).openFile(this.entry.file);
						}),
				)
				.addItem((item) =>
					item
						.setTitle('Delete entry')
						.setIcon('trash-2')
						.setWarning(true)
						.onClick(() => void this.confirmDelete()),
				)
				.showAtMouseEvent(event);
		});
	}

	private async renderBody(body: HTMLElement) {
		try {
			const content = await this.app.vault.cachedRead(this.entry.file);
			if (this.isUnloaded) return;
			const markdown = content.slice(getFrontMatterInfo(content).contentStart);
			if (this.entry.type !== 'photo') {
				await this.render(markdown, this.foldable(body));
				return;
			}
			const { embeds, rest } = splitLeadingEmbeds(markdown);
			// Pictures stacked one per row make a tall post, so the pictures and the
			// caption fold together. A grid is compact, and only its caption folds.
			const stacked = embeds.length > 1 && this.entry.layout === 'single';
			const folded = stacked ? body.createDiv({ cls: 'micro-journal-folded-photos' }) : undefined;
			const into = folded ? this.foldable(folded) : body;
			if (embeds.length > 0) {
				const grid = into.createDiv({ cls: 'micro-journal-photos' });
				grid.toggleClass('is-grid', embeds.length > 1 && !stacked);
				// A paragraph each, so every image is its own grid cell, or its own row.
				await this.render(embeds.join('\n\n'), grid);
			}
			if (folded) await this.render(rest, into.createDiv());
			else await this.render(rest, this.foldable(body.createDiv()));
		} catch (error) {
			console.error('Micro Journal: could not display an entry', error);
			body.setText('Could not display this entry.');
		}
	}

	/**
	 * Makes `target` fold away the end of a long text, with a button to show it.
	 * Returns the element to render the text into. Length is measured on screen,
	 * so lists and embedded images count as well as plain text.
	 */
	private foldable(target: HTMLElement): HTMLElement {
		const content = target.createDiv({ cls: 'micro-journal-clamp-content' });
		const lines = this.options.previewLines;
		if (lines <= 0) return content;

		target.addClass('micro-journal-clamp', 'is-collapsed');
		target.setCssProps({ '--micro-journal-preview-lines': String(lines) });
		const button = createEl('button', {
			cls: 'micro-journal-expand',
			attr: { type: 'button' },
		});
		button.hide();
		target.after(button);

		let expanded = this.options.expanded;
		const update = () => {
			const style = target.win.getComputedStyle(content);
			const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5;
			// A text only a line or so over the limit isn't worth folding.
			const isLong = content.offsetHeight > lineHeight * (lines + 1);
			target.toggleClass('is-collapsed', isLong && !expanded);
			button.toggle(isLong);
			button.setText(expanded ? 'Show less' : 'Show more');
			button.setAttribute('aria-expanded', String(expanded));
			// Opened, the button follows the reader down a long text, so it is always within reach.
			button.toggleClass('is-expanded', expanded);
		};
		this.registerDomEvent(button, 'click', () => {
			expanded = !expanded;
			this.options.onToggle(expanded);
			update();
			// Folding a tall card can leave its top above the screen.
			if (!expanded) this.containerEl.scrollIntoView({ block: 'nearest' });
		});
		// Runs when the text is laid out, and again when images load or the width changes.
		const observer = new (target.win as typeof window).ResizeObserver(update);
		observer.observe(content);
		this.register(() => observer.disconnect());
		return content;
	}

	private render(markdown: string, el: HTMLElement): Promise<void> {
		return MarkdownRenderer.render(this.app, markdown, el, this.entry.file.path, this);
	}

	/** Opens a picture from this entry full-screen, with the entry's other pictures a swipe away. */
	private showPicture(picture: HTMLImageElement) {
		const body = picture.closest('.micro-journal-card-body');
		const pictures = Array.from(body?.querySelectorAll('img') ?? []).filter(
			(image) => !image.hasClass('emoji') && !image.closest('a'),
		);
		const sources = pictures.map((image) => image.currentSrc || image.src);
		this.lightbox?.close();
		this.lightbox = openLightbox(
			this.containerEl.doc,
			sources,
			Math.max(0, pictures.indexOf(picture)),
		);
	}

	/** Links to notes and tags don't work in a custom view unless handled here. */
	private handleLink(event: MouseEvent) {
		const target = event.target as HTMLElement;
		// A picture in the entry opens large, unless it is part of a link.
		const picture = target.closest('img');
		if (picture && picture.closest('.micro-journal-card-body') && !picture.closest('a')) {
			event.preventDefault();
			this.showPicture(picture);
			return;
		}
		const link = target.closest('a.internal-link, a.tag');
		if (!link) return;
		event.preventDefault();
		const href = link.getAttribute('data-href') ?? link.getAttribute('href');
		if (!href) return;
		if (link.hasClass('tag')) {
			searchForTag(this.app, href);
		} else {
			void this.app.workspace.openLinkText(
				href,
				this.entry.file.path,
				Keymap.isModEvent(event) || 'tab',
			);
		}
	}

	private async confirmDelete() {
		const { file } = this.entry;
		let images: TFile[] = [];
		try {
			images = await findUnusedImages(this.app, file);
		} catch (error) {
			// Without a reliable answer, the images are kept.
			console.error('Micro Journal: could not check which images are used', error);
		}
		new ConfirmDeleteModal(this.app, file, images, (chosen) =>
			void this.delete(chosen),
		).open();
	}

	private async delete(images: TFile[]) {
		const { fileManager } = this.app;
		try {
			// The feed removes the card when the vault reports the deletion.
			await fileManager.trashFile(this.entry.file);
		} catch (error) {
			console.error('Micro Journal: could not delete an entry', error);
			new Notice('Could not delete the entry.');
			return;
		}
		try {
			for (const image of images) await fileManager.trashFile(image);
		} catch (error) {
			console.error('Micro Journal: could not delete an image', error);
			new Notice('The entry was deleted, but not all of its images.');
		}
	}
}
