import { pastedImages } from '../photos/paste';

/** Calls `onImages` when images are pasted. Returns a function that stops it. */
export function listenForImagePaste(
	doc: Document,
	onImages: (images: File[]) => void,
): () => void {
	const onPaste = (event: ClipboardEvent) => {
		const data = event.clipboardData;
		if (!data) return;
		const images = pastedImages(data.getData('text/plain'), Array.from(data.files));
		if (images.length === 0) return;
		event.preventDefault();
		onImages(images);
	};
	// On the document, so pasting works even when no field has focus.
	doc.addEventListener('paste', onPaste);
	return () => doc.removeEventListener('paste', onPaste);
}
