import type { MetadataRoute } from 'next';
import { APP } from '@/lib/config';
export default function manifest(): MetadataRoute.Manifest { return { name: APP.fullName, short_name: APP.name, description: APP.tagline, start_url: '/projects', scope: '/', display: 'standalone', background_color: '#0b1326', theme_color: '#14213d', icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }; }
