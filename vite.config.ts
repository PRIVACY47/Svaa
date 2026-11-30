import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './', // relative asset paths, so the build also works from a sub-folder such as GitHub Pages
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
