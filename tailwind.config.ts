import type { Config } from 'tailwindcss';
const v = (n: string) => `var(--${n})`;
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { bg: v('bg'), panel: v('panel'), raised: v('raised'), line: v('line'), ink: v('ink'), mute: v('mute'), accent: v('accent'), accentink: v('accent-ink'), navy: '#14213d', crane: '#facc15' },
    fontFamily: { sans: ['Inter Variable', 'Inter', 'system-ui', 'sans-serif'], mono: ['JetBrains Mono Variable', 'JetBrains Mono', 'monospace'] },
  } },
} satisfies Config;
