import type { App } from 'obsidian';
import { FEED_VIEW_TYPE } from './feed-view';

/** Shows the feed in a main tab, reusing one that is already open. */
export async function openFeed(app: App) {
	const { workspace } = app;
	let leaf = workspace.getLeavesOfType(FEED_VIEW_TYPE)[0];
	if (!leaf) {
		leaf = workspace.getLeaf('tab');
		await leaf.setViewState({ type: FEED_VIEW_TYPE, active: true });
	}
	await workspace.revealLeaf(leaf);
}
