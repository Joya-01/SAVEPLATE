import path from 'node:path';
import { config } from 'dotenv';

// Genkit runs in a plain Node process; load Next-style local env files explicitly.
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

import '@/ai/flows/categorize-donations.ts';
import '@/ai/flows/generate-recipes.ts';