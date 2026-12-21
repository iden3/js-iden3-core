import { Poseidon, Q } from '@iden3/js-crypto/bls12381';
import { Curve } from '../curve';

// BLS12381 is the scalar field of the BLS12-381 curve, used by the iden3 circuits on the
// feat/bls12381 branch. Its order is 255 bits, wider than the BN254 one, so a claim slot or an
// identity state can have bit 254 set.
//
// This is a separate entry point ('@iden3/js-iden3-core/bls12381') so the Poseidon constants
// table stays out of the root bundle. For a DID, compose
// DID.parseFromId(BLS12381.idGenesisFromIdenState(typ, state)); DID.newFromIdenState is BN254.
export const BLS12381 = new Curve('bls12381', Q, (inputs) => Poseidon.hash(inputs));
