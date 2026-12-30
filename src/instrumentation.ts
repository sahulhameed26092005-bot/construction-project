export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') { const { assertConfig } = await import('./server/store'); try { assertConfig(); } catch (e) { console.error((e as Error).message); if (!process.env.VERCEL) process.exit(1); /* on Vercel every request is refused with this message */ } }
}
