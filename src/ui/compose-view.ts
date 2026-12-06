import { ItemView, WorkspaceLeaf } from 'obsidian';
import type MicroJournalPlugin from '../main';
import { ComposeForm } from './compose-form';

export const COMPOSE_VIEW_TYPE = 'micro-journal-compose';

/**
 * The compose form as a full-screen view, used on phones and tablets. Obsidian
 * keeps a view clear of the keyboard, which it can't do for a window.
 */
export class ComposeView extends ItemView {
	private form?: ComposeForm;

	constructor(
		leaf: WorkspaceLeaf,
		private plugin: MicroJournalPlugin,
	) {
		super(leaf);
	}

	getViewType(): string {
		return COMPOSE_VIEW_TYPE;
	}

	getDisplayText(): string {
		return 'New entry';
	}

	getIcon(): string {
		return 'square-pen';
	}

	async onOpen() {
		this.contentEl.addClass('micro-journal-compose-view');
		this.form = new ComposeForm(
			this.plugin,
			{ close: () => this.leaf.detach(), scope: this.scope, showButtons: false },
			this.contentEl,
		);
		// The buttons go in the view's header, which the keyboard never covers.
		this.addAction('trash-2', 'Discard', () => this.form?.discard());
		this.addAction('send', 'Post', () => void this.form?.post());
	}

	async onClose() {
		this.form?.dispose();
		this.contentEl.empty();
	}
}
