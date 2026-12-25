import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, process.cwd()).VITE_BASE_PATH || "./",
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "supabase", test: /@supabase/ },
            { name: "charts", test: /recharts|d3-|victory-vendor|redux/ },
            {
              name: "react",
              test: /node_modules[\\/]react(-dom|-router)?[\\/]/,
            },
          ],
        },
      },
    },
  },
}));
