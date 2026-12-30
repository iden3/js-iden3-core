import commonJS from '@rollup/plugin-commonjs';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import typescript from '@rollup/plugin-typescript';
import packageJson from '../package.json' with { type: 'json' };
import tsConfig from '../tsconfig.json' with { type: 'json' };

const peers = Object.keys(packageJson.peerDependencies || {});
// Rollup matches an array of strings by exact id only, so a predicate is needed to also
// externalize subpaths such as '@iden3/js-crypto/bls12381'.
const isPeer = (id) => peers.some((pkg) => id === pkg || id.startsWith(`${pkg}/`));
const external = (id) => isPeer(id);

// The bls12381 entry needs Curve, which reaches Claim, Id, ElemBytes and Constants. Bundling
// those into it as well would give the two entry points a private copy each, so `instanceof
// Claim` and `err === Constants.ERRORS.DATA_OVERFLOW` would be false across them. Keep the
// import external and emit it as the package's own name, so both entry points share one copy.
// The umd bundles are standalone scripts and cannot share anything, so they keep bundling it.
// `external` sees the import as written, `output.paths` sees it resolved, so both forms match.
const isCore = (id) => id === '../curve' || /[\\/]src[\\/]curve(\.ts)?$/.test(id);
const externalSharingCore = (id) => isPeer(id) || isCore(id);
const corePaths = (id) => (isCore(id) ? packageJson.name : id);
const compilerOptions = {
  ...tsConfig.compilerOptions,
  outDir: undefined,
  declarationDir: undefined,
  declaration: undefined,
  sourceMap: undefined,
  declarationMap: undefined
};

const entries = [
  { key: '.', input: 'src/index.ts', name: 'Iden3Core', sharesCore: false },
  { key: './bls12381', input: 'src/bls12381/index.ts', name: 'Iden3CoreBls12381', sharesCore: true }
];

const plugins = () => [
  typescript({
    compilerOptions
  }),
  commonJS(),
  nodeResolve({
    browser: true
  })
];

export default entries.flatMap(({ key, input, name, sharesCore }) => [
  // esm browser
  {
    input,
    external: sharesCore ? externalSharingCore : external,
    // keep the rewritten core import a bare specifier instead of a './' relative path
    makeAbsoluteExternalsRelative: false,
    plugins: plugins(),
    output: [
      {
        format: 'es',
        file: packageJson.exports[key].browser,
        sourcemap: true,
        ...(sharesCore ? { paths: corePaths } : {})
      }
    ],
    treeshake: {
      preset: 'smallest'
    }
  },
  // umd browser
  {
    input,
    external: [],
    plugins: plugins(),
    output: [
      {
        format: 'iife',
        file: packageJson.exports[key].umd,
        name,
        sourcemap: true
      }
    ],
    treeshake: {
      preset: 'smallest'
    }
  }
]);
