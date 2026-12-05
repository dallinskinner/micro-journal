import { App, Modal, Setting } from 'obsidian';

/** Asks whether link previews may make network requests. */
export class EnablePreviewsModal extends Modal {
	private answer?: boolean;

	constructor(
		app: App,
		/** Gets undefined if the window was dismissed without choosing. */
		private onDone: (enable: boolean | undefined) => void,
	) {
		super(app);
	}

	onOpen() {
		this.setTitle('Enable link previews?');
		this.contentEl.createEl('p', {
			text: 'To show a title, description and image, your device requests the linked page and its preview image. The websites involved see those requests. The image is saved to your vault.',
		});
		this.contentEl.createEl('p', {
			text: 'You can change this later in the plugin settings.',
		});
		new Setting(this.contentEl)
			.addButton((button) =>
				button.setButtonText('Not now').onClick(() => this.choose(false)),
			)
			.addButton((button) =>
				button
					.setButtonText('Enable previews')
					.setCta()
					.onClick(() => this.choose(true)),
			);
	}

	onClose() {
		this.contentEl.empty();
		this.onDone(this.answer);
	}

	private choose(enable: boolean) {
		this.answer = enable;
		this.close();
	}
}
