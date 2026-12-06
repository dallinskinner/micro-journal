import { Notice, Setting } from 'obsidian';
import type MicroJournalPlugin from '../main';
import { ACCEPTED_IMAGES } from '../photos/image-types';
import { prepareAvatar, saveAvatar } from '../signature/avatar';
import { currentSignature } from '../signature/signature';

/** Fills in a settings row for choosing the avatar. */
export function buildAvatarSetting(setting: Setting, plugin: MicroJournalPlugin) {
	setting
		.setName('Avatar')
		.setDesc(
			'Shown with each new entry. A square copy is saved in your vault, and entries keep the avatar they were posted with.',
		);
	const preview = setting.controlEl.createEl('img', {
		cls: 'micro-journal-avatar-preview',
		attr: { alt: '' },
	});
	const input = setting.controlEl.createEl('input', {
		type: 'file',
		attr: { accept: ACCEPTED_IMAGES },
	});
	input.hide();
	let remove!: HTMLButtonElement;

	const refresh = () => {
		const avatar = currentSignature(plugin.app, plugin.settings)?.avatar;
		preview.toggle(Boolean(avatar));
		remove.toggle(Boolean(avatar));
		if (avatar) preview.src = plugin.app.vault.getResourcePath(avatar);
	};

	setting.addButton((button) =>
		button.setButtonText('Choose image').onClick(() => input.click()),
	);
	setting.addButton((button) => {
		remove = button.buttonEl;
		button.setButtonText('Remove').onClick(async () => {
			plugin.settings.signatureAvatar = '';
			await plugin.saveSettings();
			refresh();
		});
	});

	input.addEventListener('change', () => {
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		void (async () => {
			try {
				const prepared = await prepareAvatar(file);
				const saved = await saveAvatar(
					plugin.app,
					prepared,
					`${plugin.settings.feedFolder}/avatar`,
				);
				plugin.settings.signatureAvatar = saved.path;
				await plugin.saveSettings();
				refresh();
			} catch (error) {
				console.error('Micro Journal: could not set the avatar', error);
				new Notice(`Could not set the avatar. ${error instanceof Error ? error.message : ''}`);
			}
		})();
	});
	refresh();
}
