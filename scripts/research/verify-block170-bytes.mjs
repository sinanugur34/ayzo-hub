import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
// Public historical bytes, transcribed from:
// https://bitcoin.stackexchange.com/questions/114118/how-are-txids-determined-from-the-raw-hex-data-of-a-block-also-what-is-the-coi
// https://bitcoin.stackexchange.com/questions/114108/what-are-the-components-of-the-raw-block-shown-in-this-image
// Cross-check: https://www.blockchain.com/explorer/blocks/btc/170
// Protocol: https://developer.bitcoin.org/reference/block_chain.html
const hex=s=>Buffer.from(s.replace(/\s/g,''),'hex');
const hash=b=>createHash('sha256').update(createHash('sha256').update(b).digest()).digest();
const id=b=>Buffer.from(b).reverse().toString('hex');
const header=hex('01000000 55bd840a78798ad0 da853f68974f3d18 3e2bd1db6a842c1f eecf222a00000000 ff104ccb05421ab9 3e63f8c3ce5c2c2e 9dbb37de2764b3a3 175c8166562cac7d 51b96a49 ffff001d 283e9e70');
const coinbase=hex('01000000010000000000000000000000000000000000000000000000000000000000000000ffffffff0704ffff001d0102ffffffff0100f2052a01000000434104d46c4968bde02899d2aa0963367c7a6ce34eec332b32e42e5f3407e052d64ac625da6f0718e7b302140434bd725706957c092db53805b821a85b23a7ac61725bac00000000');
const payment=hex('0100000001c997a5 e56e104102fa209c 6a852dd90660a20b 2d9c352423edce25 857fcd3704000000 004847304402204e 45e16932b8af5149 61a1d3a1a25fdf3f 4f7732e9d624c6c6 1548ab5fb8cd4102 20181522ec8eca07 de4860a4acdd1290 9d831cc56cbbac46 22082221a8768d1d 0901ffffffff0200 ca9a3b0000000043 4104ae1a62fe09c5 f51b13905f07f06b 99a2f7159b2225f3 74cd378d71302fa2 8414e7aab37397f5 54a7df5f142c21c1 b7303b8a0626f1ba ded5c72a704f7e6c d84cac00286bee00 00000043410411db 93e1dcdb8a016b49 840f8c53bc1eb68a 382e97b1482ecad7 b148a6909a5cb2e0 eaddfb84ccf97444 64f82e160bfa9b8b 64f9d4c03f999b86 43f656b412a3ac00 000000');
const root=hash(Buffer.concat([hash(coinbase),hash(payment)]));
assert.equal(header.length,80);
assert.equal(id(hash(coinbase)),'b1fea52486ce0c62bb442b530a3f0132b826c74e473d1f2c220bfa78111c5082');
assert.equal(id(hash(payment)),'f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16');
assert.deepEqual(root,header.subarray(36,68));
const blockHash=id(hash(header));
assert.equal(blockHash,'00000000d1145790a8694403d4063f323d499e655c83426834d4ce2f8dd4a2ee');
const bits=header.readUInt32LE(72);
assert.equal(bits,0x1d00ffff);
const target=BigInt(bits&0x007fffff)<<BigInt(8*((bits>>>24)-3));
assert.ok(BigInt('0x'+blockHash)<=target);
const modified=Buffer.from(payment); modified[modified.length-5]^=1;
assert.notDeepEqual(hash(Buffer.concat([hash(coinbase),hash(modified)])),root);
console.log(JSON.stringify({kind:'historical-byte-replay',blockHeightReference:170,blockHash,coinbaseTxid:id(hash(coinbase)),paymentTxid:id(hash(payment)),merkleRoot:id(root),proofOfWorkAtDeclaredTarget:true,tamperDetected:true,headerBytes:header.length,transactionBytes:[coinbase.length,payment.length],totalBlockBytes:header.length+1+coinbase.length+payment.length,scope:'Historical public hex replay; not current best-chain, full consensus, signature or independent node verification.'},null,2));
