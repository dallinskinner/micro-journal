import { App, Modal, Setting, TFile } from 'obsidian';

/** Asks before an entry is deleted, and whether its unused images go too. */
export class ConfirmDeleteModal extends Modal {
	private deleteImages = true;

	constructor(
		app: App,
		private file: TFile,
		private unusedImages: TFile[],
		/** Gets the images to delete along with the entry. */
		private onConfirm: (images: TFile[]) => void,
	) {
		super(app);
	}

	onOpen() {
		this.setTitle('Delete entry?');
		this.contentEl.createEl('p', {
			text: `"${this.file.name}" will be deleted according to your deleted files setting.`,
		});
		const count = this.unusedImages.length;
		if (count > 0) {
			new Setting(this.contentEl)
				.setName(count === 1 ? 'Also delete its image' : `Also delete its ${count} images`)
				.setDesc(
					`Not used by other notes: ${this.unusedImages.map((image) => image.name).join(', ')}`,
				)
				.addToggle((toggle) =>
					toggle.setValue(this.deleteImages).onChange((value) => {
						this.deleteImages = value;
					}),
				);
		}
		new Setting(this.contentEl)
			.addButton((button) =>
				button.setButtonText('Cancel').onClick(() => this.close()),
			)
			.addButton((button) => {
				button.buttonEl.addClass('mod-warning');
				button.setButtonText('Delete').onClick(() => {
					this.close();
					this.onConfirm(this.deleteImages ? this.unusedImages : []);
				});
			});
	}

	onClose() {
		this.contentEl.empty();
	}
}
