import { poseidon } from '@iden3/js-crypto';
import { Claim } from './claim';
import { Constants } from './constants';
import { ElemBytes } from './elemBytes';
import { Id } from './id';
import { inField } from './utils';

// Curve is the scalar field that identity data lives in: the order of the field that Claim
// slots and identity states must fit in, and the Poseidon hash over that field. These are the
// only two things in this package that depend on the field.
//
// The identifier layout (31 bytes, 27-byte genesis, checksum) and the claim layout (slot
// positions, flags, schema hash, revocation nonce) are the same on every curve. Only the field
// bound and the hash differ.
//
// The existing Claim, Id and utils functions behave as the methods of BN254. BLS12381 lives in
// '@iden3/js-iden3-core/bls12381' so its Poseidon constants stay out of the root bundle.
export class Curve {
  constructor(
    readonly name: string,
    readonly q: bigint,
    readonly hash: (inputs: bigint[]) => bigint
  ) {}

  toString(): string {
    return this.name;
  }

  // inField reports whether i is in [0, order).
  inField(i: bigint): boolean {
    return inField(i, this.q);
  }

  // newElemBytesFromInt creates new ElemBytes from a bigint.
  // Throws DATA_OVERFLOW if the value does not fit in the curve's field.
  newElemBytesFromInt(i: bigint): ElemBytes {
    return ElemBytes.fromInt(i, this.q);
  }

  // newClaimFromBigInts creates a new Claim from 8 bigints (index 0..3, then value 0..3), each of
  // which must fit in the curve's field.
  newClaimFromBigInts(raw: bigint[]): Claim {
    if (raw.length !== 8) {
      throw new Error('expected 8 slots');
    }
    const c = new Claim();
    for (let i = 0; i < 4; i++) {
      c.index[i] = new ElemBytes().setBigInt(raw[i], this.q);
      c.value[i] = new ElemBytes().setBigInt(raw[i + 4], this.q);
    }
    return c;
  }

  // setIndexDataInts sets data to index slots A & B of the claim.
  // Throws ErrSlotOverflow if a value does not fit in the curve's field.
  setIndexDataInts(c: Claim, slotA: bigint | null, slotB: bigint | null): void {
    c.setIndexDataInts(slotA, slotB, this.q);
  }

  // setValueDataInts sets data to value slots A & B of the claim.
  // Throws ErrSlotOverflow if a value does not fit in the curve's field.
  setValueDataInts(c: Claim, slotA: bigint | null, slotB: bigint | null): void {
    c.setValueDataInts(slotA, slotB, this.q);
  }

  // setIndexMerklizedRoot sets merklized root to the index of the claim. Removes root from
  // value[2] if any. Throws ErrSlotOverflow if r does not fit in the curve's field; the flag is
  // already set and value[2] already cleared by then.
  setIndexMerklizedRoot(c: Claim, r: bigint): void {
    c.setIndexMerklizedRoot(r, this.q);
  }

  // setValueMerklizedRoot sets merklized root to the value of the claim. Removes root from
  // index[2] if any. Throws ErrSlotOverflow if r does not fit in the curve's field; the flag is
  // already set and index[2] already cleared by then.
  setValueMerklizedRoot(c: Claim, r: bigint): void {
    c.setValueMerklizedRoot(r, this.q);
  }

  // claimFromBinary creates a Claim from the binary form that Claim.marshalBinary returns, each
  // slot of which must fit in the curve's field. Note that the legacy Claim.unMarshalBinary and
  // Claim.fromHex do not validate slots unless given a q.
  claimFromBinary(data: Uint8Array): Claim {
    const c = new Claim();
    c.unMarshalBinary(data, this.q);
    return c;
  }

  // claimFromHex creates a Claim from the hex form that Claim.hex returns, each slot of which
  // must fit in the curve's field.
  claimFromHex(hex: string): Claim {
    return new Claim().fromHex(hex, this.q);
  }

  // claimFromJSON creates a Claim from the JSON form that Claim.marshalJson returns, each slot of
  // which must fit in the curve's field.
  claimFromJSON(json: string): Claim {
    return new Claim().unMarshalJson(json, this.q);
  }

  // hIndex calculates the hash of the Index of the Claim with the curve's Poseidon.
  hIndex(c: Claim): bigint {
    return this.hash(ElemBytes.elemBytesToInts(c.index));
  }

  // hValue calculates the hash of the Value of the Claim with the curve's Poseidon.
  hValue(c: Claim): bigint {
    return this.hash(ElemBytes.elemBytesToInts(c.value));
  }

  // hiHv returns the HIndex and HValue of the Claim.
  hiHv(c: Claim): { hi: bigint; hv: bigint } {
    return { hi: this.hIndex(c), hv: this.hValue(c) };
  }

  // profileId calculates the Profile Id from the Identity and profile nonce. If nonce is null or
  // zero the id is returned unchanged.
  profileId(id: Id, nonce: bigint | null): Id {
    return Id.profileId(id, nonce, this.hash);
  }

  // idGenesisFromIdenState calculates the genesis Id from an Identity State.
  // Throws DATA_OVERFLOW if the state does not fit in the curve's field.
  idGenesisFromIdenState(typ: Uint8Array, state: bigint): Id {
    return Id.idGenesisFromIdenState(typ, state, this.q);
  }

  // idenState calculates the Identity State from the Claims Tree Root, Revocation Tree Root and
  // Roots Tree Root, with the curve's Poseidon.
  idenState(clr: bigint, rer: bigint, ror: bigint): bigint {
    return this.hash([clr, rer, ror]);
  }

  // checkGenesisStateId checks if the state is genesis for the id.
  checkGenesisStateId(id: bigint, state: bigint): boolean {
    const userId = Id.fromBigInt(id);
    const identifier = this.idGenesisFromIdenState(userId.type(), state);
    return id === identifier.bigInt();
  }
}

// BN254 is the scalar field of the BN254 curve, used by the iden3 circuits by default. Q is 254
// bits.
export const BN254 = new Curve('bn254', Constants.Q, (inputs) => poseidon.hash(inputs));
