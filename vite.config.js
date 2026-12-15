import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// Site is served at zypp.app/creator/, so built asset URLs need this prefix.
export default defineConfig({ base: "/creator/", plugins: [react(), tailwindcss()], server: { port: 5173 } });
