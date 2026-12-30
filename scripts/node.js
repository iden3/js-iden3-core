import { exit } from 'node:process';
import { build } from 'esbuild';

import pkg from '../package.json' with { type: 'json' };

const external = [
  ...Object.keys(pkg.dependencies || {}),
  ...Object.keys(pkg.peerDependencies || {})
];

// The bls12381 entry needs Curve, which reaches Claim, Id, ElemBytes and Constants. Bundling
// those into it as well would give the two entry points a private copy each, so `instanceof
// Claim` and `err === Constants.ERRORS.DATA_OVERFLOW` would be false across them. Resolve the
// import to the package's own root instead, which Node reads back through the exports map, so
// both entry points share one copy of the core at runtime.
const shareCoreWithRoot = {
  name: 'share-core-with-root',
  setup(build) {
    build.onResolve({ filter: /^\.\.\/curve$/ }, () => ({ path: pkg.name, external: true }));
  }
};

const entries = [
  { entry: 'src/index.ts', name: 'index', plugins: [] },
  { entry: 'src/bls12381/index.ts', name: 'bls12381', plugins: [shareCoreWithRoot] }
];

for (const { entry, name, plugins } of entries) {
  const baseConfig = {
    entryPoints: [entry],
    bundle: true,
    minify: false,
    sourcemap: true,
    platform: 'node',
    target: 'es2022',
    outfile: `dist/node/esm/${name}.js`,
    format: 'esm',
    external,
    plugins
  };

  build({
    ...baseConfig
  }).catch(() => exit(1));

  build({
    ...baseConfig,
    format: 'cjs',
    outfile: `dist/node/cjs/${name}.cjs`
  }).catch(() => exit(1));
}
