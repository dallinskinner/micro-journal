import { Platform } from 'obsidian';
import type MicroJournalPlugin from '../main';
import { ComposeModal } from './compose-modal';
import { COMPOSE_VIEW_TYPE } from './compose-view';

/** Shows the compose form: a full-screen view on phones and tablets, else a window. */
export async function openCompose(plugin: MicroJournalPlugin) {
	if (!Platform.isMobile) {
		new ComposeModal(plugin).open();
		return;
	}
	const { workspace } = plugin.app;
	let leaf = workspace.getLeavesOfType(COMPOSE_VIEW_TYPE)[0];
	if (!leaf) {
		leaf = workspace.getLeaf('tab');
		await leaf.setViewState({ type: COMPOSE_VIEW_TYPE, active: true });
	}
	await workspace.revealLeaf(leaf);
}
