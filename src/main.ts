import { Plugin } from 'obsidian';
import { registerCommands } from './commands';
import { EntryStore } from './entries/entry-store';
import {
	MicroJournalSettings,
	MicroJournalSettingTab,
	parseSettings,
} from './settings';
import { COMPOSE_VIEW_TYPE, ComposeView } from './ui/compose-view';
import { openCompose } from './ui/open-compose';
import { followAvatarRenames } from './signature/signature';
import { ComposeDraft, createDraft } from './ui/draft';
import { FEED_VIEW_TYPE, FeedView } from './ui/feed-view';

export default class MicroJournalPlugin extends Plugin {
	settings!: MicroJournalSettings;
	/** The unposted entry shown by the compose window. */
	draft: ComposeDraft = createDraft();
	private store!: EntryStore;

	async onload() {
		await this.loadSettings();
		const store = (this.store = this.addChild(
			new EntryStore(this.app, () => this.settings.feedFolder),
		));
		this.registerView(
			FEED_VIEW_TYPE,
			(leaf) =>
				new FeedView(leaf, store, {
					pageSize: () => this.settings.pageSize,
					previewLines: () => this.settings.previewLines,
					compose: () => void openCompose(this),
				}),
		);
		this.registerView(COMPOSE_VIEW_TYPE, (leaf) => new ComposeView(leaf, this));
		// A compose view saved with the workspace would open empty after a restart.
		this.app.workspace.onLayoutReady(() =>
			this.app.workspace.detachLeavesOfType(COMPOSE_VIEW_TYPE),
		);
		followAvatarRenames(this);
		registerCommands(this);
		this.addSettingTab(new MicroJournalSettingTab(this.app, this));
	}

	async loadSettings() {
		this.settings = parseSettings(await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
		this.store.settingsChanged();
	}
}
