import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './', // relative asset paths, so the build also works from a sub-folder such as GitHub Pages
  plugins: [react(), tailwindcss()],
  // ngrok addresses are allowed so the dev server can be shared through a tunnel.
  server: { port: 5173, allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.app', '.ngrok.dev'] },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
