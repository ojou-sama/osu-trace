// Daily puzzle dates, and dailies as the admin page sees them.

/** What the admin sends to save a daily. A null id adds a new one. */
export type DailyInput = { id: number | null; date: string; startId: number; endId: number };

export type AdminDaily = {
	id: number;
	/** YYYY-MM-DD, in UTC. */
	date: string;
	startId: number;
	endId: number;
	/** Null if the set is not in the catalog. */
	startName: string | null;
	endName: string | null;
};

const isId = (value: unknown) =>
	typeof value === 'number' && Number.isInteger(value) && value > 0 && value < 2 ** 31;

/** Returns null unless the value is a complete daily with a real date. */
export function parseDailyInput(value: unknown): DailyInput | null {
	const { id, date, startId, endId } = (value ?? {}) as Partial<DailyInput>;
	if (id !== null && !isId(id)) return null;
	if (!isId(startId) || !isId(endId)) return null;
	if (typeof date !== 'string' || !isDate(date)) return null;

	return { id: id!, date, startId: startId!, endId: endId! };
}

/** A real YYYY-MM-DD date, so not February 30th. */
export function isDate(date: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
	const parsed = new Date(`${date}T00:00:00Z`);
	return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
}

export function nextDay(date: string): string {
	const next = new Date(`${date}T00:00:00Z`);
	next.setUTCDate(next.getUTCDate() + 1);
	return next.toISOString().slice(0, 10);
}
