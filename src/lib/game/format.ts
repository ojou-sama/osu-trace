/** Formats milliseconds as m:ss in whole seconds, or "-" when there is no time yet. */
export function formatTime(ms: number | null): string {
	if (ms === null) return '-';
	const seconds = Math.floor(Math.max(0, ms) / 1000);
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
