import { Modal, Notice, Setting } from 'obsidian';
import { createEntry } from '../entries/entry-writer';
import { normalizeTags } from '../entries/format';
import { parseHttpUrl } from '../links/url';
import type MicroJournalPlugin from '../main';
import type { NoteContent } from '../types';
import { addLinkFields, addTypeSwitch, ComposeType, LinkDraft } from './compose-fields';
import { LinkPreview } from './link-preview';

/** Quick compose window for a new entry. */
export class ComposeModal extends Modal {
	private type: ComposeType = 'text';
	private body = '';
	private tags = '';
	private link: LinkDraft = { url: '', title: '', description: '', site: '' };
	private preview?: LinkPreview;
	private saving = false;

	constructor(private plugin: MicroJournalPlugin) {
		super(plugin.app);
	}

	onOpen() {
		this.setTitle('New entry');
		this.modalEl.addClass('micro-journal-compose');

		const switchEl = this.contentEl.createDiv();
		const link = addLinkFields(this.contentEl, this.link);
		this.preview = new LinkPreview(this.plugin, link);
		const textarea = this.contentEl.createEl('textarea', {
			cls: 'micro-journal-compose-body',
			attr: { rows: '8' },
		});
		textarea.addEventListener('input', () => {
			this.body = textarea.value;
		});

		// What was typed is kept when switching back and forth.
		addTypeSwitch(switchEl, this.type, (type) => {
			this.type = type;
			const isLink = type === 'link';
			link.container.toggle(isLink);
			textarea.placeholder = isLink ? 'Add a comment (optional)…' : 'Write something…';
			(isLink ? link.urlInput : textarea).focus();
		});

		new Setting(this.contentEl)
			.setName('Tags')
			.setDesc('Separate with spaces or commas.')
			.addText((text) =>
				text.onChange((value) => {
					this.tags = value;
				}),
			);

		new Setting(this.contentEl).addButton((button) =>
			button
				.setButtonText('Post')
				.setCta()
				.onClick(() => void this.post()),
		);

		this.scope.register(['Mod'], 'Enter', () => {
			void this.post();
			return false;
		});

		(this.type === 'link' ? link.urlInput : textarea).focus();
	}

	onClose() {
		this.preview?.clear();
		this.contentEl.empty();
	}

	/** The note to write, or a message saying what is missing. */
	private buildContent(): NoteContent | string {
		const content: NoteContent = {
			type: this.type,
			created: new Date(),
			tags: normalizeTags(this.tags),
			body: this.body,
		};
		if (this.type === 'text') {
			return this.body.trim() ? content : 'Write something before posting.';
		}
		const url = parseHttpUrl(this.link.url);
		if (!url) return 'Enter a URL that starts with http:// or https://.';
		const { title, description, site } = this.link;
		return {
			...content,
			link: {
				url,
				title: title.trim(),
				description: description.trim(),
				site: site.trim(),
			},
		};
	}

	private async post() {
		if (this.saving) return;
		const content = this.buildContent();
		if (typeof content === 'string') {
			new Notice(content);
			return;
		}
		this.saving = true;
		try {
			const file = await createEntry(
				this.app,
				this.plugin.settings.feedFolder,
				content,
				content.link && this.preview?.imageFor(content.link.url),
			);
			new Notice(`Posted to ${file.path}`);
			this.close();
		} catch (error) {
			// Leave the window open so the text isn't lost.
			console.error('Micro Journal: could not save the entry', error);
			new Notice(
				`Could not save the entry. ${error instanceof Error ? error.message : ''}`,
			);
		} finally {
			this.saving = false;
		}
	}
}
