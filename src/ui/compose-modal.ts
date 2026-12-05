import { Modal, Notice, Setting } from 'obsidian';
import { Attachments, createEntry } from '../entries/entry-writer';
import { normalizeTags } from '../entries/format';
import { parseHttpUrl } from '../links/url';
import type MicroJournalPlugin from '../main';
import { imageExtension } from '../photos/image-types';
import { pastedImages } from '../photos/paste';
import type { NoteContent, PostType } from '../types';
import { addLinkFields, addTypeSwitch, LinkDraft } from './compose-fields';
import { LinkPreview } from './link-preview';
import { PhotoPicker } from './photo-picker';

/** Quick compose window for a new entry. */
export class ComposeModal extends Modal {
	private type: PostType = 'text';
	private body = '';
	private tags = '';
	private link: LinkDraft = { url: '', title: '', description: '', site: '' };
	private preview?: LinkPreview;
	private photos?: PhotoPicker;
	private stopPasteListener?: () => void;
	private saving = false;

	constructor(private plugin: MicroJournalPlugin) {
		super(plugin.app);
	}

	onOpen() {
		this.setTitle('New entry');
		this.modalEl.addClass('micro-journal-compose');

		const switchEl = this.contentEl.createDiv();
		const photos = (this.photos = new PhotoPicker(this.contentEl));
		const link = addLinkFields(this.contentEl, this.link);
		this.preview = new LinkPreview(this.plugin, link);
		const textarea = this.contentEl.createEl('textarea', {
			cls: 'micro-journal-compose-body',
			attr: { rows: '8' },
		});
		textarea.addEventListener('input', () => {
			this.body = textarea.value;
		});

		const prompts: Record<PostType, string> = {
			text: 'Write something…',
			photo: 'Add a caption (optional)…',
			link: 'Add a comment (optional)…',
		};
		const focus: Record<PostType, () => void> = {
			text: () => textarea.focus(),
			photo: () => photos.focus(),
			link: () => link.urlInput.focus(),
		};
		// What was entered is kept when switching between types.
		const selectType = addTypeSwitch(switchEl, this.type, (type) => {
			this.type = type;
			photos.containerEl.toggle(type === 'photo');
			link.container.toggle(type === 'link');
			textarea.placeholder = prompts[type];
			focus[type]();
		});

		// On the document, so pasting works even when no field has focus.
		const doc = this.modalEl.doc;
		const onPaste = (event: ClipboardEvent) => {
			const data = event.clipboardData;
			if (!data) return;
			const images = pastedImages(data.getData('text/plain'), Array.from(data.files));
			if (images.length === 0) return;
			event.preventDefault();
			// Unsupported images get a notice, without changing the post type.
			const usable = images.some((file) => imageExtension(file.type, file.name));
			if (usable && this.type !== 'photo') {
				selectType('photo');
				textarea.focus();
			}
			photos.add(images);
		};
		doc.addEventListener('paste', onPaste);
		this.stopPasteListener = () => doc.removeEventListener('paste', onPaste);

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

		focus[this.type]();
	}

	onClose() {
		this.stopPasteListener?.();
		this.preview?.clear();
		this.photos?.clear();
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
		if (this.type === 'photo') {
			return this.photos?.files.length ? content : 'Add a photo before posting.';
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

	/** Only the files that belong to the type being posted. */
	private attachments(content: NoteContent): Attachments {
		return {
			photos: content.type === 'photo' ? this.photos?.files : undefined,
			preview: content.link && this.preview?.imageFor(content.link.url),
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
				this.attachments(content),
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
