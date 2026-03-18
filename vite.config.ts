import { defineConfig } from "vite";

// Obsidian and Electron packages that must not be bundled
const OBSIDIAN_EXTERNALS = [
  "obsidian",
  "electron",
  "@codemirror/autocomplete",
  "@codemirror/commands",
  "@codemirror/language",
  "@codemirror/lint",
  "@codemirror/search",
  "@codemirror/state",
  "@codemirror/view",
  "@lezer/common",
  "@lezer/lr",
];

export default defineConfig({
  build: {
    lib: {
      entry: "src/main.ts",
      formats: ["cjs"],
      fileName: () => "main.js",
    },
    outDir: ".",
    emptyOutDir: false,
    sourcemap: "inline",
    cssCodeSplit: false,
    rollupOptions: {
      external: OBSIDIAN_EXTERNALS,
      output: {
        // Obsidian expects a single CommonJS file
        exports: "default",
      },
    },
  },
  test: {
    environment: "node",
  },
});
