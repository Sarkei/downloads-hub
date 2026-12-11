import { build } from 'esbuild';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

await build({
  entryPoints: ['server/index.ts'],
  outfile: 'build/server.cjs',
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  sourcemap: true,
  external: [...Object.keys(pkg.dependencies ?? {})],
  logLevel: 'warning',
  define: { 'process.env.NODE_ENV': '"production"' },
});
