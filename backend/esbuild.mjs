import esbuild from "esbuild";
import { performance } from "node:perf_hooks";
import { readFileSync } from "node:fs";
import { dirname } from "node:path";

function formatDuration(ms) {
  if (ms < 1000) {
    return `${ms.toFixed(0)} ms`;
  }

  const seconds = ms / 1000;

  if (seconds < 60) {
    return `${seconds.toFixed(2)} s`;
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = (seconds % 60).toFixed(2);

  return `${minutes} m ${remainingSeconds} s`;
}

function readBuildConfig() {
  const pkg = JSON.parse(readFileSync("./package.json", "utf-8"));

  const entryPoint = pkg.source ?? pkg.module ?? "src/index.ts";
  const outdir = pkg.main ? dirname(pkg.main) : "build";

  return { entryPoint, outdir };
}

async function build() {
  const { entryPoint, outdir } = readBuildConfig();
  const start = performance.now();

  await esbuild.build({
    entryPoints: [entryPoint],
    bundle: true,
    platform: "node",
    target: "node18",
    outdir,
    sourcemap: true,
    format: "cjs",
    minify: true,
    packages: "external",
  });

  const end = performance.now();
  const duration = formatDuration(end - start);

  console.log(`✅ Build completed in ${duration}`);
}

await build().catch((err) => {
  console.error("❌ Build failed:", err);
  process.exit(1);
});
