import type MicroJournalPlugin from './main';
import { openCompose } from './ui/open-compose';
import { openFeed } from './ui/open-feed';

export function registerCommands(plugin: MicroJournalPlugin) {
	const compose = () => void openCompose(plugin);

	plugin.addCommand({
		id: 'new-entry',
		name: 'New entry',
		callback: compose,
	});
	plugin.addRibbonIcon('square-pen', 'New entry', compose);

	const showFeed = () => void openFeed(plugin.app);

	plugin.addCommand({
		id: 'open-feed',
		name: 'Open feed',
		callback: showFeed,
	});
	plugin.addRibbonIcon('newspaper', 'Open feed', showFeed);
}
