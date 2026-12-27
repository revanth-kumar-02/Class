import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Reuse root .env (SUPABASE_URL / SUPABASE_ANON_KEY) locally without duplicating secrets.
// In hosted deploys (Vercel / Netlify / Cloudflare Pages), either VITE_SUPABASE_* or SUPABASE_* works.
export default defineConfig({
  plugins: [react()],
  envDir: '..',
  envPrefix: ['VITE_', 'SUPABASE_'],
});
