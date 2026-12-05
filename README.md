# Micro Journal

A feed of short text, photo and link entries, stored as markdown notes in your Obsidian vault.

Micro Journal is in early development. It is still being polished.

## Posting

Select the **New entry** ribbon icon, or run **Micro Journal: New entry** from the command palette. Choose **Text**, **Photo** or **Link**. For a text post, write your text. For a photo post, select **Add photos**, pick one or more images, or paste them, and write a caption if you like. Pasting an image while writing another type of post switches to **Photo**. Images are saved, at their original size, to your vault's attachment location when you post. For a link post, enter a web address and, if you like, a title and a comment. Add tags if you like, and select **Post** (or press Ctrl+Enter, Cmd+Enter on Apple devices).

## Feed

Select the **Open feed** ribbon icon, or run **Micro Journal: Open feed** from the command palette, to see your entries newest first, loaded a page at a time as you scroll. The feed updates itself when notes in the feed folder change. Photo posts with several images show them in a two-column grid. Each card can open its note or delete it, after asking whether to also delete images no other note or canvas uses, and selecting a tag searches for it.

## Link previews

With previews enabled, pasting a web address into a link post (or leaving the URL field) fills in a title, description, site name and image, which you can edit before posting.

**Network use:** your device requests the linked page, and then the preview image it names, which may be on another server. Those websites see the requests, including your IP address. No third-party preview service is used. The image is saved in your vault as an attachment, so viewing the feed makes no preview requests.

Some sites block these requests or provide no preview information. You can always post the plain link.

## Settings

- **Feed folder:** the folder that holds your entries (default `Feed`). Subfolders are ignored.
- **Entries per page:** how many entries the feed loads at a time.
- **Fetch link previews:** off until you enable it, here or in the prompt shown the first time you add a link. See [Link previews](#link-previews).

## Development

- `npm install` to install dependencies.
- `npm run dev` to build in watch mode.
- `npm run dev:vault` to build into a vault. First copy `.env.example` to `.env` and set your vault's plugin folder.
- `npm run build` for a production build.
- `npm test` and `npm run lint` to check changes.
- `npm run seed` to add 200 dummy entries to the vault in `.env`, and `npm run seed -- --clean` to delete them.
