import { Modal } from 'obsidian';
import type MicroJournalPlugin from '../main';
import { ComposeForm } from './compose-form';

/** The compose form in a window, used on desktop. */
export class ComposeModal extends Modal {
	private form?: ComposeForm;

	constructor(private plugin: MicroJournalPlugin) {
		super(plugin.app);
	}

	onOpen() {
		this.setTitle('New entry');
		this.modalEl.addClass('micro-journal-compose');
		this.form = new ComposeForm(
			this.plugin,
			{ close: () => this.close(), scope: this.scope, showButtons: true },
			this.contentEl,
		);
	}

	onClose() {
		this.form?.dispose();
		this.contentEl.empty();
	}
}
