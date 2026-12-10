import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

// The website and the offline Android app both ship this same classic script.
const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const motion = require.resolve("motion/package.json");
const framer = createRequire(motion).resolve("framer-motion/package.json");
const confetti = require.resolve("canvas-confetti/package.json");
const licenses = await Promise.all([
  readFile(path.join(path.dirname(motion), "LICENSE.md"), "utf8"),
  readFile(path.join(path.dirname(framer), "LICENSE.md"), "utf8"),
  readFile(path.join(path.dirname(confetti), "LICENSE"), "utf8"),
]);
const banner = "/*! Generated with npm run build:tracker-motion.\n"
  + licenses.map(text => text.trim().replace(/\r\n/g, "\n")).join("\n\n") + "\n*/";

await build({
  root,
  configFile: false,
  publicDir: false,
  resolve: { preserveSymlinks: true },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: "public/goal-tracker",
    emptyOutDir: false,
    lib: {
      entry: path.join(root, "src/features/goal-tracker/effects.js"),
      name: "PlannerMotion",
      formats: ["iife"],
      fileName: () => "effects.js",
    },
    rollupOptions: { output: { banner } },
  },
});
