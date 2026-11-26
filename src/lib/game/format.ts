/** Formats milliseconds as m:ss.s, or "-" when there is no time yet. */
export function formatTime(ms: number | null): string {
	if (ms === null) return '-';
	const seconds = Math.max(0, ms) / 1000;
	return `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;
}
