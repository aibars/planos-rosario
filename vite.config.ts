/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { apiPlugin } from "./dev/apiPlugin";

export default defineConfig({
  plugins: [react(), apiPlugin()],
  test: {
    globals: true,
    environment: "node",
    environmentMatchGlobs: [["src/**", "jsdom"]],
    setupFiles: ["./vitest.setup.ts"],
  },
});
