/** The path if it stays on this site, otherwise null. */
export function safePath(path: string | null | undefined): string | null {
	return path?.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\') ? path : null;
}
