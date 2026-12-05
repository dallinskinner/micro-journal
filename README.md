# Micro Journal

A feed of short text, photo and link entries, stored as markdown notes in your Obsidian vault.

Micro Journal is in early development. So far you can post text and link entries and read them in the feed; photo posts and link previews are not built yet.

## Posting

Select the **New entry** ribbon icon, or run **Micro Journal: New entry** from the command palette. Choose **Text** or **Link**. For a text post, write your text. For a link post, enter a web address and, if you like, a title and a comment. Add tags if you like, and select **Post** (or press Ctrl+Enter, Cmd+Enter on Apple devices).

## Feed

Select the **Open feed** ribbon icon, or run **Micro Journal: Open feed** from the command palette, to see your entries newest first, loaded a page at a time as you scroll. The feed updates itself when notes in the feed folder change. Each card can open its note or delete it, after asking, and selecting a tag searches for it.

## Settings

- **Feed folder:** the folder that holds your entries (default `Feed`). Subfolders are ignored.
- **Entries per page:** how many entries the feed loads at a time.
- **Fetch link previews:** off by default. Link previews are not built yet. Once they are, turning this on lets the plugin request a linked page from its website to get a title, description and image.

## Development

- `npm install` to install dependencies.
- `npm run dev` to build in watch mode.
- `npm run dev:vault` to build into a vault. First copy `.env.example` to `.env` and set your vault's plugin folder.
- `npm run build` for a production build.
- `npm test` and `npm run lint` to check changes.
- `npm run seed` to add 200 dummy entries to the vault in `.env`, and `npm run seed -- --clean` to delete them.
