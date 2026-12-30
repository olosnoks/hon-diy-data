import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site at the root of skondata.olosnoks.com; Tauri loads it from the
// app bundle at /. HONDALOG_BASE picks: scripts/release sets it per target.
const base = process.env.HONDALOG_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [react()],
  clearScreen: false,
  server: { port: 5173, strictPort: true },
  build: { target: 'es2022', sourcemap: true, outDir: 'dist' },
  envPrefix: ['VITE_', 'TAURI_'],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    // The golden files from the Python exporter carry local times written in US Central time: the tests
    // read them in that zone wherever they run (a GitHub runner is on UTC).
    env: { TZ: 'America/Chicago' },
  },
});
