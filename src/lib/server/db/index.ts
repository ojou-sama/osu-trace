import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import * as env from '$app/env/private';

// Idle connections are closed so Railway can put the app to sleep.
export const db = drizzle(postgres(env.DATABASE_URL, { idle_timeout: 60 }), { schema });
