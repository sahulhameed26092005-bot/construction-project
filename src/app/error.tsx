'use client';
export default function Err({ reset }: { error: Error; reset: () => void }) { return <div className="p-8 grid place-content-center text-center gap-3"><b>This page could not be shown</b><button className="btn btn-p" onClick={reset}>Try again</button></div>; }
