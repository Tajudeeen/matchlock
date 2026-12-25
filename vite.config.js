import { defineConfig } from "vite";
import { globSync, readFileSync } from "node:fs";
export default defineConfig(({ mode }) => ({
  base: "./",
  worker: { format: "es" },
  build: {
    target: "es2022",
    assetsInlineLimit: mode === "offline" ? 200000 : 4096,
    outDir: mode === "offline" ? "offline" : "dist",
  },
  plugins: [
    {
      name: "fhe-assets",
      apply: "build",
      buildStart() {
        if (mode === "offline") return;
        const base = "node_modules/@fhevm/sdk/_esm/wasm/";
        for (const file of globSync("**/*.wasm", { cwd: base }))
          this.emitFile({
            type: "asset",
            fileName: "assets/" + file,
            source: readFileSync(base + file),
          });
      },
    },
  ],
}));
