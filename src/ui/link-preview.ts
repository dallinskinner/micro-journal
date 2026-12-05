import { Setting } from 'obsidian';
import { fetchImage, fetchMetadata, PreviewImage } from '../links/fetch-preview';
import { parseHttpUrl } from '../links/url';
import type MicroJournalPlugin from '../main';
import type { LinkFields } from './compose-fields';
import { EnablePreviewsModal } from './enable-previews-modal';

/**
 * The preview in the compose window. It fetches when a URL is pasted or the URL
 * field is left, never while typing, so half-typed addresses aren't requested.
 */
export class LinkPreview {
	private containerEl: HTMLElement;
	/** The URL the preview belongs to. */
	private url?: string;
	private image?: PreviewImage;
	private imageSrc?: string;
	private autoTitle = '';
	/** Goes up whenever the preview is cleared, so late responses are ignored. */
	private generation = 0;
	private asking = false;

	constructor(
		private plugin: MicroJournalPlugin,
		private fields: LinkFields,
	) {
		this.containerEl = fields.container.createDiv();
		const input = fields.urlInput;
		input.addEventListener('input', () => {
			if (this.url && parseHttpUrl(input.value) !== this.url) this.clear();
		});
		input.addEventListener('change', () => void this.load());
		// The pasted text is in the field only after the event has finished.
		input.addEventListener('paste', () => window.setTimeout(() => void this.load()));
	}

	/** The saved image, if it belongs to the URL being posted. */
	imageFor(url: string): PreviewImage | undefined {
		return url === this.url ? this.image : undefined;
	}

	/** Forgets the preview and anything it filled in. */
	clear() {
		this.generation++;
		this.url = undefined;
		this.image = undefined;
		if (this.imageSrc) URL.revokeObjectURL(this.imageSrc);
		this.imageSrc = undefined;
		const { draft, titleInput } = this.fields;
		if (draft.title === this.autoTitle) draft.title = titleInput.value = '';
		this.autoTitle = '';
		draft.description = draft.site = '';
		this.containerEl.empty();
	}

	private async load() {
		const url = parseHttpUrl(this.fields.draft.url);
		if (!url || url === this.url) return;
		if (!(await this.isAllowed())) return;
		// The field may have changed, or a load started, while asking.
		if (url !== parseHttpUrl(this.fields.draft.url) || url === this.url) return;

		this.clear();
		this.url = url;
		const generation = this.generation;
		const status = this.containerEl.createEl('p', {
			cls: 'micro-journal-preview-status',
			text: 'Loading preview (you can post without waiting)…',
		});
		try {
			const metadata = await fetchMetadata(url);
			if (generation !== this.generation) return;
			const { draft, titleInput } = this.fields;
			if (!draft.title && metadata.title) {
				draft.title = titleInput.value = this.autoTitle = metadata.title;
			}
			draft.description = metadata.description ?? '';
			draft.site = metadata.site ?? '';
			if (!metadata.title && !metadata.description && !metadata.imageUrl) {
				status.setText('This page has no preview information.');
				return;
			}
			status.remove();
			this.addFields();
			if (metadata.imageUrl) await this.loadImage(metadata.imageUrl, generation);
		} catch (error) {
			if (generation !== this.generation) return;
			console.warn('Micro Journal: could not load a link preview', error);
			status.setText('Could not load a preview. You can still post the link.');
			// Leaving the field again retries.
			this.url = undefined;
		}
	}

	private async isAllowed(): Promise<boolean> {
		const { settings } = this.plugin;
		if (settings.fetchLinkPreviews) return true;
		if (settings.linkPreviewsAnswered || this.asking) return false;
		this.asking = true;
		const answer = await new Promise<boolean | undefined>((resolve) =>
			new EnablePreviewsModal(this.plugin.app, resolve).open(),
		);
		this.asking = false;
		if (answer === undefined) return false;
		settings.fetchLinkPreviews = answer;
		settings.linkPreviewsAnswered = true;
		await this.plugin.saveSettings();
		return answer;
	}

	private addFields() {
		const { draft } = this.fields;
		new Setting(this.containerEl).setName('Description').addTextArea((text) =>
			text.setValue(draft.description).onChange((value) => {
				draft.description = value;
			}),
		);
		new Setting(this.containerEl).setName('Site').addText((text) =>
			text.setValue(draft.site).onChange((value) => {
				draft.site = value;
			}),
		);
	}

	private async loadImage(imageUrl: string, generation: number) {
		try {
			const image = await fetchImage(imageUrl);
			if (generation !== this.generation) return;
			this.image = image;
			// Shown from the downloaded bytes, so the site isn't asked twice.
			this.imageSrc = URL.createObjectURL(
				new Blob([image.data], { type: image.mimeType }),
			);
			const row = new Setting(this.containerEl).setName('Image');
			row.controlEl.createEl('img', {
				cls: 'micro-journal-preview-image',
				attr: { src: this.imageSrc, alt: '' },
			});
			row.addButton((button) =>
				button.setButtonText('Remove').onClick(() => {
					this.image = undefined;
					row.settingEl.remove();
				}),
			);
		} catch (error) {
			// The rest of the preview is still useful.
			console.warn('Micro Journal: could not load a preview image', error);
		}
	}
}
