import {
	App,
	getFrontMatterInfo,
	Keymap,
	MarkdownRenderChild,
	MarkdownRenderer,
	Notice,
	setIcon,
} from 'obsidian';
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
		header.createEl('time', {
			text: new Date(this.entry.created).toLocaleString(undefined, {
				dateStyle: 'medium',
				timeStyle: 'short',
			}),
		});
		const actions = header.createDiv({ cls: 'micro-journal-card-actions' });
		this.addAction(actions, 'file-text', 'Open note', (event) => {
			const where = Keymap.isModEvent(event) || 'tab';
			void this.app.workspace.getLeaf(where).openFile(this.entry.file);
		});
		this.addAction(actions, 'trash-2', 'Delete entry', () => {
			new ConfirmDeleteModal(this.app, this.entry.file, () => void this.delete()).open();
		});

		if (this.entry.link) addLinkBlock(this.app, card, this.entry.link, this.entry.file.path);

		const body = card.createDiv({
			cls: 'micro-journal-card-body markdown-rendered',
		});

		if (this.entry.tags.length > 0) {
			const footer = card.createDiv({ cls: 'micro-journal-card-tags' });
			for (const tag of this.entry.tags) {
				footer.createEl('a', { cls: 'tag', text: `#${tag}`, href: `#${tag}` });
			}
		}

		this.registerDomEvent(card, 'click', (event) => this.handleLink(event));
		this.rendered = this.renderBody(body);
	}

	onunload() {
		this.isUnloaded = true;
	}

	private addAction(
		parent: HTMLElement,
		icon: string,
		label: string,
		onClick: (event: MouseEvent) => void,
	) {
		const button = parent.createEl('button', {
			cls: 'clickable-icon',
			attr: { 'aria-label': label },
		});
		setIcon(button, icon);
		this.registerDomEvent(button, 'click', onClick);
	}

	private async renderBody(body: HTMLElement) {
		try {
			const content = await this.app.vault.cachedRead(this.entry.file);
			if (this.isUnloaded) return;
			const markdown = content.slice(getFrontMatterInfo(content).contentStart);
			await MarkdownRenderer.render(
				this.app,
				markdown,
				body,
				this.entry.file.path,
				this,
			);
		} catch (error) {
			console.error('Micro Journal: could not display an entry', error);
			body.setText('Could not display this entry.');
		}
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

	private async delete() {
		try {
			// The feed removes the card when the vault reports the deletion.
			await this.app.fileManager.trashFile(this.entry.file);
		} catch (error) {
			console.error('Micro Journal: could not delete an entry', error);
			new Notice('Could not delete the entry.');
		}
	}
}
