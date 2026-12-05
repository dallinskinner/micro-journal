# CLAUDE.md

@AGENTS.md

## API reference

Use `node_modules/obsidian/obsidian.d.ts` as the reference for the Obsidian API. Check signatures and TSDoc comments there instead of relying on memory.

## Obsidian conventions

- Use the `register*` helpers (`registerEvent`, `registerDomEvent`, `registerInterval`, and so on) so listeners and timers are cleaned up on unload.
- Avoid `innerHTML`, `outerHTML` and `insertAdjacentHTML`. Build DOM with `createEl`, `createDiv`, `createSpan` and `setText`.
- Set `isDesktopOnly` in `manifest.json` honestly: `true` if the plugin uses Node or Electron APIs or otherwise doesn't work on mobile.

## Tests

`npm test` type-checks and runs `tests/` with `node:test` (needs Node 22.18 or later). Tested modules, such as `src/entries/format.ts`, must not import from `obsidian` at runtime, and their runtime imports of other source files need the `.ts` extension.

## Development from WSL

- `npm run dev:vault` watches and builds into the Windows-side dev vault. Its plugin folder is set by `OBSIDIAN_PLUGIN_DIR` in `.env` (not committed; see `.env.example`). Quote the path in shell commands, since it may contain spaces.
- `OBSIDIAN_PLUGIN_DIR` sets the output folder for dev builds. Without it, `npm run dev` writes to the project root. `npm run build` always writes to the project root.
- Only `main.js`, `manifest.json`, `styles.css` and `.hotreload` belong in the vault's plugin folder. Keep `node_modules` and sources out of the vault.
