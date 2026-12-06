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
import { searchForTag } from './open-search';

/** One entry in the feed. */
export class EntryCard extends MarkdownRenderChild {
	/** Settles when the card's markdown has been rendered, or has failed to. */
	rendered: Promise<void> = Promise.resolve();
	private isUnloaded = false;

	constructor(
		containerEl: HTMLElement,
		private app: App,
		private entry: Entry,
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
				await this.render(markdown, body);
				return;
			}
			const { embeds, rest } = splitLeadingEmbeds(markdown);
			if (embeds.length > 0) {
				const grid = body.createDiv({ cls: 'micro-journal-photos' });
				grid.toggleClass('is-grid', embeds.length > 1);
				// A paragraph each, so every image is its own grid cell.
				await this.render(embeds.join('\n\n'), grid);
			}
			await this.render(rest, body.createDiv());
		} catch (error) {
			console.error('Micro Journal: could not display an entry', error);
			body.setText('Could not display this entry.');
		}
	}

	private render(markdown: string, el: HTMLElement): Promise<void> {
		return MarkdownRenderer.render(this.app, markdown, el, this.entry.file.path, this);
	}

	/** Links to notes and tags don't work in a custom view unless handled here. */
	private handleLink(event: MouseEvent) {
		const target = event.target as HTMLElement;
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
