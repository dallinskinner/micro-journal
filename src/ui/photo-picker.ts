import { Notice, setIcon, Setting } from 'obsidian';
import { ACCEPTED_IMAGES, imageExtension } from '../photos/image-types';

/** Chooses the images of a photo entry. Nothing is saved until posting. */
export class PhotoPicker {
	readonly containerEl: HTMLElement;
	private thumbnailsEl: HTMLElement;
	private button!: HTMLButtonElement;
	/** Addresses of the thumbnails on screen. */
	private addresses = new Set<string>();

	/** `photos` is the draft's list of chosen files, in order. It is changed here. */
	constructor(
		parent: HTMLElement,
		private photos: File[],
	) {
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
		for (const file of photos) this.addThumbnail(file);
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
			this.photos.push(file);
			this.addThumbnail(file);
		}
	}

	/** Releases the thumbnails. The chosen files stay in the list. */
	dispose() {
		for (const address of this.addresses) URL.revokeObjectURL(address);
		this.addresses.clear();
	}

	private addThumbnail(file: File) {
		const address = URL.createObjectURL(file);
		this.addresses.add(address);
		const item = this.thumbnailsEl.createDiv({ cls: 'micro-journal-thumbnail' });
		item.createEl('img', { attr: { src: address, alt: file.name } });
		const remove = item.createEl('button', {
			cls: 'micro-journal-thumbnail-remove',
			attr: { type: 'button', 'aria-label': `Remove ${file.name}` },
		});
		setIcon(remove, 'x');
		remove.addEventListener('click', () => {
			URL.revokeObjectURL(address);
			this.addresses.delete(address);
			const index = this.photos.indexOf(file);
			if (index !== -1) this.photos.splice(index, 1);
			item.remove();
		});
	}
}
