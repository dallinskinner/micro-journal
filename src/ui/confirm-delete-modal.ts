import { App, Modal, Setting, TFile } from 'obsidian';

/** Asks before an entry is deleted. */
export class ConfirmDeleteModal extends Modal {
	constructor(
		app: App,
		private file: TFile,
		private onConfirm: () => void,
	) {
		super(app);
	}

	onOpen() {
		this.setTitle('Delete entry?');
		this.contentEl.createEl('p', {
			text: `"${this.file.name}" will be deleted according to your deleted files setting.`,
		});
		new Setting(this.contentEl)
			.addButton((button) =>
				button.setButtonText('Cancel').onClick(() => this.close()),
			)
			.addButton((button) => {
				button.buttonEl.addClass('mod-warning');
				button.setButtonText('Delete').onClick(() => {
					this.close();
					this.onConfirm();
				});
			});
	}

	onClose() {
		this.contentEl.empty();
	}
}
