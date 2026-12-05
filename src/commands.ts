import type MicroJournalPlugin from './main';
import { ComposeModal } from './ui/compose-modal';
import { openFeed } from './ui/open-feed';

export function registerCommands(plugin: MicroJournalPlugin) {
	const compose = () => new ComposeModal(plugin).open();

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
