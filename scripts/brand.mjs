// Makes every icon from public/brand/symbol.svg
import fs from 'node:fs'; import sharp from 'sharp';
const svg = fs.readFileSync('public/brand/symbol.svg', 'utf8'), inner = svg.replace(/^[\s\S]*?<rect width="512"[^>]*>/, '').replace('</svg>', '');
const png = (s, n, f) => sharp(Buffer.from(s), { density: 300 }).resize(n, n).png().toFile(f);
const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#14213d"/><g transform="translate(71.7 71.7) scale(.72)">${inner}</g></svg>`;
const mono = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${inner.replace(/#(facc15|f8fafc|f97316)/g, '#111111')}</svg>`;
fs.writeFileSync('public/brand/symbol-mono.svg', mono);
fs.writeFileSync('public/brand/logo-horizontal.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1960 512" role="img" aria-label="INFRONEX"><g>${svg.replace(/<\/?svg[^>]*>/g, '')}</g><text x="600" y="345" font-family="Inter, Arial, sans-serif" font-weight="700" font-size="236" fill="#14213d">INFRONEX</text></svg>`);
await png(svg, 192, 'public/icons/icon-192.png'); await png(svg, 512, 'public/icons/icon-512.png'); await png(mask, 512, 'public/icons/maskable-512.png'); await png(mask, 180, 'public/icons/apple-touch-icon.png'); await png(svg, 48, 'public/icons/favicon-48.png'); await png(mask, 72, 'public/icons/badge-72.png');
fs.copyFileSync('public/brand/symbol.svg', 'src/app/icon.svg');
