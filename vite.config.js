import { defineConfig } from 'vite';

export default defineConfig({
  preview: {
    // The public preview is reverse-proxied through a per-worker omgithub.com host.
    allowedHosts: ['.omgithub.com'],
  },
});
