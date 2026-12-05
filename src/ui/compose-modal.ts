import { Modal, Notice, Setting } from 'obsidian';
import { createEntry } from '../entries/entry-writer';
import { normalizeTags } from '../entries/format';
import type MicroJournalPlugin from '../main';

/** Quick compose window for a new text entry. */
export class ComposeModal extends Modal {
	private body = '';
	private tags = '';
	private saving = false;

	constructor(private plugin: MicroJournalPlugin) {
		super(plugin.app);
	}

	onOpen() {
		this.setTitle('New entry');
		this.modalEl.addClass('micro-journal-compose');

		const textarea = this.contentEl.createEl('textarea', {
			cls: 'micro-journal-compose-body',
			attr: { rows: '8', placeholder: 'Write something…', 'aria-label': 'Entry text' },
		});
		textarea.addEventListener('input', () => {
			this.body = textarea.value;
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

		textarea.focus();
	}

	onClose() {
		this.contentEl.empty();
	}

	private async post() {
		if (this.saving) return;
		if (this.body.trim() === '') {
			new Notice('Write something before posting.');
			return;
		}
		this.saving = true;
		try {
			const file = await createEntry(this.app, this.plugin.settings.feedFolder, {
				type: 'text',
				created: new Date(),
				tags: normalizeTags(this.tags),
				body: this.body,
			});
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
