# js-iden3-core

[![CI](https://github.com/iden3/js-iden3-core/actions/workflows/ci.yaml/badge.svg)](https://github.com/iden3/js-iden3-core/actions/workflows/ci.yaml)

TypeScript low-level API to create and manipulate iden3 Claims.

## WARNING

All code here is experimental and WIP

## Curves

Claims, ids and identity states use BN254 by default. `BN254` and `BLS12381` are `Curve` values
that carry the scalar field order and the Poseidon hash. Everything else (id layout, claim slot
layout) is the same on both.

```ts
import { BN254 } from '@iden3/js-iden3-core';
import { BLS12381 } from '@iden3/js-iden3-core/bls12381';

const state = BLS12381.idenState(clr, rer, ror);
const id = BLS12381.idGenesisFromIdenState(typ, state);
```

`BLS12381` lives in its own entry point so its Poseidon constants stay out of the root bundle. It
needs a `@iden3/js-crypto` version that exports `./bls12381`. The two entry points share one copy
of `Claim`, `Id` and `ElemBytes`, so `instanceof` and `Constants.ERRORS` identity hold across them;
the `umd` builds are standalone scripts and are the exception. `DID.newFromIdenState` stays BN254;
for BLS12-381 use `DID.parseFromId(BLS12381.idGenesisFromIdenState(typ, state))`.

## Testing

`npm run test`

## License

js-iden3-core is part of the iden3 project copyright 2024 0kims association

This project is licensed under either of

- [Apache License, Version 2.0](https://www.apache.org/licenses/LICENSE-2.0) ([`LICENSE-APACHE`](LICENSE-APACHE))
- [MIT license](https://opensource.org/licenses/MIT) ([`LICENSE-MIT`](LICENSE-MIT))

at your option.
