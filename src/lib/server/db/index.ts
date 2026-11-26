import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import * as env from '$app/env/private';

export const db = drizzle(postgres(env.DATABASE_URL), { schema });
