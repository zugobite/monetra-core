import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts', 'src/tokens/index.ts'],
  format: ['cjs', 'esm'],
  dts: false,
  // Both entry points have to share one currency registry. Without splitting,
  // a token defined through "monetra-core/tokens" is unknown to "monetra-core".
  splitting: true,
  sourcemap: false,
  // Anyone auditing the package can read what they install. Applications that
  // want smaller files minify them in their own build.
  minify: false,
  // Errors report `constructor.name`, which bundling could otherwise change.
  keepNames: true,
  treeshake: true,
  clean: true,
});
