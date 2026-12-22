import { Notice, Scope, Setting } from 'obsidian';
import { Attachments, createEntry } from '../entries/entry-writer';
import { buildConversationBody, hasMessages } from '../conversation/format';
import { normalizeTags } from '../entries/format';
import { parseHttpUrl } from '../links/url';
import type MicroJournalPlugin from '../main';
import { imageExtension } from '../photos/image-types';
import type { NoteContent, PostType } from '../types';
import { addLinkFields, addTypeSwitch } from './compose-fields';
import { addConversationFields } from './conversation-fields';
import { ComposeDraft, createDraft } from './draft';
import { currentSignature, addSignature } from '../signature/signature';
import { listenForImagePaste } from './image-paste';
import { LinkPreview } from './link-preview';
import { PhotoPicker } from './photo-picker';

/** Where the form is shown: a window, or a full-screen view. */
export interface ComposeHost {
	/** Closes the window or view. */
	close(): void;
	/** Takes the Ctrl+Enter shortcut. */
	scope: Scope | null;
	/** Whether the form shows its own Post and Discard buttons. */
	showButtons: boolean;
}

/** The form for a new entry. The draft keeps what was entered between uses. */
export class ComposeForm {
	private draft: ComposeDraft;
	private preview: LinkPreview;
	private photos: PhotoPicker;
	private stopPasteListener: () => void;

	constructor(
		private plugin: MicroJournalPlugin,
		private host: ComposeHost,
		parent: HTMLElement,
	) {
		const draft = (this.draft = plugin.draft);
		const signature = currentSignature(plugin.app, plugin.settings);
		addSignature(
			parent,
			signature?.name || undefined,
			signature?.avatar ? plugin.app.vault.getResourcePath(signature.avatar) : undefined,
			{ small: true },
		);
		const switchEl = parent.createDiv();
		const photos = (this.photos = new PhotoPicker(parent, draft));
		const link = addLinkFields(parent, draft.link);
		this.preview = new LinkPreview(plugin, link, draft.preview);
		const chat = addConversationFields(parent, draft.conversation, plugin.settings.conversationModel);
		const textarea = parent.createEl('textarea', {
			cls: 'micro-journal-compose-body',
			attr: { rows: '8' },
		});
		textarea.value = draft.body;
		textarea.addEventListener('input', () => {
			draft.body = textarea.value;
		});

		const prompts: Record<PostType, string> = {
			text: 'Write something…',
			photo: 'Add a caption (optional)…',
			link: 'Add a comment (optional)…',
			conversation: '',
		};
		const focus: Record<PostType, () => void> = {
			text: () => textarea.focus(),
			photo: () => photos.focus(),
			link: () => link.urlInput.focus(),
			conversation: () => chat.focus(),
		};
		// What was entered is kept when switching between types.
		const selectType = addTypeSwitch(switchEl, draft.type, (type) => {
			draft.type = type;
			photos.containerEl.toggle(type === 'photo');
			link.container.toggle(type === 'link');
			chat.container.toggle(type === 'conversation');
			// A conversation is made of its messages, so it has no separate text box.
			textarea.toggle(type !== 'conversation');
			textarea.placeholder = prompts[type];
			focus[type]();
		});

		this.stopPasteListener = listenForImagePaste(parent.doc, (images) => {
			// Unsupported images get a notice, without changing the post type.
			const usable = images.some((file) => imageExtension(file.type, file.name));
			if (usable && draft.type !== 'photo') {
				selectType('photo');
				textarea.focus();
			}
			photos.add(images);
		});

		new Setting(parent)
			.setName('Tags')
			.setDesc('Separate with spaces or commas.')
			.addText((text) => {
				// Tags are typed as written, so the phone keyboard shouldn't capitalize or correct them.
				text.inputEl.autocapitalize = 'off';
				text.inputEl.spellcheck = false;
				text.inputEl.setAttribute('autocorrect', 'off');
				text.setValue(draft.tags).onChange((value) => {
					draft.tags = value;
				});
			});
		if (host.showButtons) {
			new Setting(parent)
				.addButton((button) => button.setButtonText('Discard').onClick(() => this.discard()))
				.addButton((button) =>
					button
						.setButtonText('Post')
						.setCta()
						.onClick(() => void this.post()),
				);
		}

		host.scope?.register(['Mod'], 'Enter', () => {
			void this.post();
			return false;
		});
		focus[draft.type]();
	}

	/** Releases what is on screen. The draft keeps what was entered. */
	dispose() {
		this.stopPasteListener();
		this.preview.dispose();
		this.photos.dispose();
	}

	/** Throws away the draft and closes. */
	discard() {
		this.plugin.draft = createDraft();
		this.host.close();
	}

	/** The note to write, or a message saying what is missing. */
	private buildContent(): NoteContent | string {
		const { type, tags, body, photos, photoLayout, link, conversation } = this.draft;
		const { settings } = this.plugin;
		const content: NoteContent = {
			type,
			created: new Date(),
			tags: normalizeTags(tags),
			body,
			// Read now, not when the form opened, since this is who is posting.
			signature: settings.signatureName ? { name: settings.signatureName } : undefined,
		};
		if (type === 'text') {
			return body.trim() ? content : 'Write something before posting.';
		}
		if (type === 'conversation') {
			if (!hasMessages(conversation.messages)) return 'Add a message before posting.';
			const model = conversation.model.replace(/\s+/g, ' ').trim();
			return {
				...content,
				model: model || undefined,
				body: buildConversationBody(conversation.title, model, conversation.messages),
			};
		}
		if (type === 'photo') {
			if (photos.length === 0) return 'Add a photo before posting.';
			// Only written when it matters: several pictures, laid out other than the default.
			return photos.length > 1 && photoLayout === 'single' ? { ...content, layout: photoLayout } : content;
		}
		const url = parseHttpUrl(link.url);
		if (!url) return 'Enter a URL that starts with http:// or https://.';
		return {
			...content,
			link: {
				url,
				title: link.title.trim(),
				description: link.description.trim(),
				site: link.site.trim(),
			},
		};
	}

	/** Only the files that belong to the type being posted. */
	private attachments(content: NoteContent): Attachments {
		return {
			photos: content.type === 'photo' ? [...this.draft.photos] : undefined,
			preview: content.link && this.preview.imageFor(content.link.url),
			avatar: currentSignature(this.plugin.app, this.plugin.settings)?.avatar ?? undefined,
		};
	}

	async post() {
		const { draft } = this;
		if (draft.saving) return;
		const content = this.buildContent();
		if (typeof content === 'string') {
			new Notice(content);
			return;
		}
		draft.saving = true;
		if (currentSignature(this.plugin.app, this.plugin.settings)?.avatarMissing) {
			new Notice('Your avatar image is missing, so this entry has no avatar.');
		}
		try {
			const file = await createEntry(
				this.plugin.app,
				this.plugin.settings.feedFolder,
				content,
				this.attachments(content),
			);
			if (content.type === 'conversation' && content.model) {
				// Offered as the model next time.
				this.plugin.settings.conversationModel = content.model;
				void this.plugin.saveSettings();
			}
			if (this.plugin.draft === draft) this.plugin.draft = createDraft();
			new Notice(`Posted to ${file.path}`);
			this.host.close();
		} catch (error) {
			draft.saving = false;
			// The form stays open, and the draft is kept either way.
			console.error('Micro Journal: could not save the entry', error);
			new Notice(
				`Could not save the entry. ${error instanceof Error ? error.message : ''}`,
			);
		}
	}
}
