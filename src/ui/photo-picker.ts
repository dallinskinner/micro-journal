import { Notice, setIcon, Setting } from 'obsidian';
import { ACCEPTED_IMAGES, imageExtension } from '../photos/image-types';

/** Chooses the images of a photo entry. Nothing is saved until posting. */
export class PhotoPicker {
	readonly containerEl: HTMLElement;
	private thumbnailsEl: HTMLElement;
	private button!: HTMLButtonElement;
	/** Chosen files in order, each with the address of its thumbnail. */
	private photos = new Map<File, string>();

	constructor(parent: HTMLElement) {
		this.containerEl = parent.createDiv();
		const input = this.containerEl.createEl('input', {
			type: 'file',
			attr: { accept: ACCEPTED_IMAGES, multiple: 'true' },
		});
		input.hide();
		input.addEventListener('change', () => {
			this.add(Array.from(input.files ?? []));
			// Lets the same file be chosen again after removing it.
			input.value = '';
		});
		new Setting(this.containerEl).setName('Photos').addButton((button) => {
			this.button = button.buttonEl;
			button.setButtonText('Add photos').onClick(() => input.click());
		});
		this.thumbnailsEl = this.containerEl.createDiv({
			cls: 'micro-journal-thumbnails',
		});
	}

	get files(): File[] {
		return [...this.photos.keys()];
	}

	focus() {
		this.button.focus();
	}

	add(files: File[]) {
		for (const file of files) {
			if (!imageExtension(file.type, file.name)) {
				new Notice(`"${file.name}" is not a supported image.`);
				continue;
			}
			const address = URL.createObjectURL(file);
			this.photos.set(file, address);
			this.addThumbnail(file, address);
		}
	}

	/** Releases the thumbnails. */
	clear() {
		for (const address of this.photos.values()) URL.revokeObjectURL(address);
		this.photos.clear();
		this.thumbnailsEl.empty();
	}

	private addThumbnail(file: File, address: string) {
		const item = this.thumbnailsEl.createDiv({ cls: 'micro-journal-thumbnail' });
		item.createEl('img', { attr: { src: address, alt: file.name } });
		const remove = item.createEl('button', {
			cls: 'micro-journal-thumbnail-remove',
			attr: { type: 'button', 'aria-label': `Remove ${file.name}` },
		});
		setIcon(remove, 'x');
		remove.addEventListener('click', () => {
			URL.revokeObjectURL(address);
			this.photos.delete(file);
			item.remove();
		});
	}
}
