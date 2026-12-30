/** Hands a file to the browser as a download: it is saved, never opened in the page. */
export function saveFile(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // the browser has started the download: the object URL can go once the click is processed
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
