function required(name: string): string {
	const value = process.env[name];
	if (!value) throw new Error(`${name} is not set`);
	return value;
}

export const config = {
	port: Number(process.env.PORT ?? 1999),
	/** Where the SvelteKit app is. */
	appUrl: required('APP_URL'),
	sessionSecret: required('SESSION_SECRET'),
	gameSecret: required('GAME_SECRET')
};
