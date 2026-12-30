// Local demo: data is kept in one file on this computer (demo-data.json). Never used on a live site.
import { spawnSync, spawn } from 'node:child_process'; import fs from 'node:fs';
const env = { ...process.env, PLT_DEMO: '1', PLT_DEMO_FILE: process.env.PLT_DEMO_FILE ?? 'demo-data.json' }, next = 'node_modules/next/dist/bin/next';
if (!fs.existsSync('.next/BUILD_ID') && spawnSync(process.execPath, [next, 'build'], { stdio: 'inherit', env }).status) process.exit(1);
console.log('\nOpen http://localhost:' + (process.env.PORT ?? 3000) + '\n'); spawn(process.execPath, [next, 'start', '-H', '127.0.0.1', '-p', process.env.PORT ?? '3000'], { stdio: 'inherit', env });
