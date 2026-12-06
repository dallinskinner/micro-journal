import { Setting } from 'obsidian';
import { fetchImage, fetchMetadata, PreviewImage } from '../links/fetch-preview';
import { parseHttpUrl } from '../links/url';
import type MicroJournalPlugin from '../main';
import type { LinkFields } from './compose-fields';
import type { LinkPreviewState } from './draft';
import { EnablePreviewsModal } from './enable-previews-modal';

/**
 * The preview in the compose window. It fetches when a URL is pasted or the URL
 * field is left, never while typing, so half-typed addresses aren't requested.
 */
export class LinkPreview {
	private containerEl: HTMLElement;
	private imageSrc?: string;
	/** Goes up whenever the preview is cleared, so late responses are ignored. */
	private generation = 0;
	private asking = false;

	constructor(
		private plugin: MicroJournalPlugin,
		private fields: LinkFields,
		private state: LinkPreviewState,
	) {
		this.containerEl = fields.container.createDiv();
		const input = fields.urlInput;
		input.addEventListener('input', () => {
			if (this.state.url && parseHttpUrl(input.value) !== this.state.url) this.clear();
		});
		input.addEventListener('change', () => void this.load());
		// The pasted text is in the field only after the event has finished.
		input.addEventListener('paste', () => window.setTimeout(() => void this.load()));
		this.restore();
	}

	/** The saved image, if it belongs to the URL being posted. */
	imageFor(url: string): PreviewImage | undefined {
		return url === this.state.url ? this.state.image : undefined;
	}

	/** Releases what is on screen. A preview still loading is dropped. */
	dispose() {
		this.generation++;
		this.releaseImage();
		if (!this.state.complete) this.state.url = undefined;
	}

	/** Forgets the preview and anything it filled in. */
	private clear() {
		this.generation++;
		this.releaseImage();
		const { state } = this;
		const { draft, titleInput } = this.fields;
		if (draft.title === state.autoTitle) draft.title = titleInput.value = '';
		draft.description = draft.site = '';
		state.url = state.image = undefined;
		state.autoTitle = '';
		state.complete = state.found = false;
		this.containerEl.empty();
	}

	/** Shows the draft's preview, or loads one that was cut short. */
	private restore() {
		if (!this.state.url) {
			// Only if already allowed: opening the window never prompts.
			if (this.plugin.settings.fetchLinkPreviews) void this.load();
			return;
		}
		if (!this.state.found) return;
		this.addFields();
		if (this.state.image) this.showImage(this.state.image);
	}

	private async load() {
		const url = parseHttpUrl(this.fields.draft.url);
		if (!url || url === this.state.url) return;
		if (!(await this.isAllowed())) return;
		// The field may have changed, or a load started, while asking.
		if (url !== parseHttpUrl(this.fields.draft.url) || url === this.state.url) return;

		this.clear();
		const { state } = this;
		state.url = url;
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
				draft.title = titleInput.value = state.autoTitle = metadata.title;
			}
			draft.description = metadata.description ?? '';
			draft.site = metadata.site ?? '';
			state.found = Boolean(
				metadata.title || metadata.description || metadata.imageUrl,
			);
			if (!state.found) {
				status.setText('This page has no preview information.');
			} else {
				status.remove();
				this.addFields();
				if (metadata.imageUrl) await this.loadImage(metadata.imageUrl, generation);
			}
			if (generation === this.generation) state.complete = true;
		} catch (error) {
			if (generation !== this.generation) return;
			console.warn('Micro Journal: could not load a link preview', error);
			status.setText('Could not load a preview. You can still post the link.');
			// Leaving the field again retries.
			state.url = undefined;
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
			this.state.image = image;
			this.showImage(image);
		} catch (error) {
			// The rest of the preview is still useful.
			console.warn('Micro Journal: could not load a preview image', error);
		}
	}

	private showImage(image: PreviewImage) {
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
				this.state.image = undefined;
				row.settingEl.remove();
			}),
		);
	}

	private releaseImage() {
		if (this.imageSrc) URL.revokeObjectURL(this.imageSrc);
		this.imageSrc = undefined;
	}
}
