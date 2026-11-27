// Notices a player who has stopped using the page.
export const IDLE_LIMIT_MS = 5 * 60_000;

const ACTIVITY = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'];

/** Calls `onIdle` once after IDLE_LIMIT_MS without input. Returns a function that stops watching. */
export function watchIdle(onIdle: () => void): () => void {
	let last = Date.now();
	const seen = () => (last = Date.now());
	const options = { capture: true, passive: true };
	for (const type of ACTIVITY) window.addEventListener(type, seen, options);

	// Compares clock times, since background tabs run timers late.
	const timer = setInterval(() => {
		if (Date.now() - last < IDLE_LIMIT_MS) return;
		stop();
		onIdle();
	}, 10_000);

	function stop() {
		clearInterval(timer);
		for (const type of ACTIVITY) window.removeEventListener(type, seen, options);
	}
	return stop;
}
