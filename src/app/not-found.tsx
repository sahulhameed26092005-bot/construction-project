import Link from 'next/link';
export default function NotFound() { return <main className="min-h-screen grid place-content-center text-center gap-3 p-6"><b className="text-lg">This page was not found</b><Link className="btn btn-p" href="/projects">Go to Project Storage</Link></main>; }
