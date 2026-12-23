import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const here = import.meta.dirname;

export default defineConfig({
  root: here,
  publicDir: `${here}/../public`,
  cacheDir: `${here}/out/.vite`,
  resolve: { tsconfigPaths: true },
  server: {
    port: Number(process.env.FILM_PORT ?? 3055),
    strictPort: true,
    hmr: false,
  },
  plugins: [tailwindcss(), viteReact()],
});
