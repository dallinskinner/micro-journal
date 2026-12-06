import { App, setIcon, TFile } from 'obsidian';
import { parseWikiLink } from '../links/url';
import type MicroJournalPlugin from '../main';
import type { MicroJournalSettings } from '../settings';

export interface CurrentSignature {
	name: string;
	/** Null if no avatar is set, or its file is missing. */
	avatar: TFile | null;
	/** True if an avatar is set but its file can't be found. */
	avatarMissing: boolean;
}

/** The signature new entries get, or null if none is set. */
export function currentSignature(
	app: App,
	settings: MicroJournalSettings,
): CurrentSignature | null {
	const avatar = settings.signatureAvatar
		? app.vault.getFileByPath(settings.signatureAvatar)
		: null;
	if (!settings.signatureName && !settings.signatureAvatar) return null;
	return {
		name: settings.signatureName,
		avatar,
		avatarMissing: Boolean(settings.signatureAvatar) && !avatar,
	};
}

/** The address of the image a `[[link]]` property points to, if it is in the vault. */
export function avatarSource(app: App, link: string | undefined, sourcePath: string) {
	const target = parseWikiLink(link);
	const file = target && app.metadataCache.getFirstLinkpathDest(target, sourcePath);
	return file ? app.vault.getResourcePath(file) : undefined;
}

/** What an entry without a name is shown as. */
export const ANONYMOUS = 'Anonymous';

/** A round avatar beside a name. A missing avatar or name is shown as a placeholder. */
export function addSignature(
	parent: HTMLElement,
	name: string | undefined,
	avatarSrc: string | undefined,
	options: { small?: boolean; prefix?: string } = {},
): HTMLElement {
	const row = parent.createDiv({ cls: 'micro-journal-signature' });
	row.toggleClass('is-small', Boolean(options.small));
	if (options.prefix) row.createSpan({ cls: 'micro-journal-signature-prefix', text: options.prefix });
	if (avatarSrc) {
		row.createEl('img', {
			cls: 'micro-journal-signature-avatar',
			attr: { src: avatarSrc, alt: '' },
		});
	} else {
		setIcon(
			row.createDiv({ cls: 'micro-journal-signature-avatar is-placeholder' }),
			'user',
		);
	}
	row.createSpan({ cls: 'micro-journal-signature-name', text: name ?? ANONYMOUS });
	return row;
}

/**
 * Keeps the setting pointing at the avatar when its file is renamed or moved.
 * Posts are not affected, since Obsidian updates their links itself.
 */
export function followAvatarRenames(plugin: MicroJournalPlugin) {
	plugin.registerEvent(
		plugin.app.vault.on('rename', (file, oldPath) => {
			if (file.path === plugin.settings.signatureAvatar || oldPath !== plugin.settings.signatureAvatar) {
				return;
			}
			plugin.settings.signatureAvatar = file.path;
			void plugin.saveSettings();
		}),
	);
}
