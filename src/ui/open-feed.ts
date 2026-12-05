import type { App } from 'obsidian';
import { FEED_VIEW_TYPE, FeedView } from './feed-view';

/** Shows the feed in a main tab, reusing one that is already open. */
export async function openFeed(app: App) {
	const { workspace } = app;
	let leaf = workspace.getLeavesOfType(FEED_VIEW_TYPE)[0];
	const isOpen = leaf !== undefined;
	if (!leaf) {
		leaf = workspace.getLeaf('tab');
		await leaf.setViewState({ type: FEED_VIEW_TYPE, active: true });
	}
	await workspace.revealLeaf(leaf);
	if (isOpen && leaf.view instanceof FeedView) leaf.view.refresh();
}
