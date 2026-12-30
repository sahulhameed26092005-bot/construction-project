import fs from 'node:fs'; import { sql } from '../src/server/schema';
fs.writeFileSync('supabase/schema.sql', sql()); console.log('supabase/schema.sql written');
