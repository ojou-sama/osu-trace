// Applies new migrations. Runs as the app's pre-deploy command on Railway.
// Unlike drizzle-kit, it prints why a migration failed.
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

const client = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
await migrate(drizzle(client), { migrationsFolder: 'drizzle' });
console.log('migrated');
await client.end();
