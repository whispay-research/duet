import { encodeAbiParameters, encodeEventTopics, toHex, type Hex } from "viem";
import { abi, ANNOUNCER, keys, MULTICALL3, paymentTx, SCHEME_ID, seal } from "whispay-nocturne";

export const TX = `0x${"ab".repeat(32)}` as Hex, ZERO = `0x${"0".repeat(64)}` as Hex, me = keys("11".repeat(32));
/** The transaction and the receipt of one ETH payment, in the form that a node sends. `value` can differ from the note. */
export function payment(to = me.address, amount = "0.01", moved = amount) {
  const p = seal(to, "ETH", amount, "Lunch"), t = paymentTx({ ...p, note: { ...p.note, amount: moved } }), from = MULTICALL3.toLowerCase();
  const log = { address: ANNOUNCER, topics: encodeEventTopics({ abi, eventName: "Announcement", args: { schemeId: SCHEME_ID, stealthAddress: p.stealth, caller: MULTICALL3 } }), data: encodeAbiParameters([{ type: "bytes" }, { type: "bytes" }], [p.ciphertext, p.metadata]), blockNumber: "0x1", blockHash: ZERO, transactionHash: TX, transactionIndex: "0x0", logIndex: "0x0", removed: false };
  return { p, log, answers: { eth_chainId: "0x1237", eth_blockNumber: "0x5",
    eth_getBlockByNumber: { number: "0x1", timestamp: toHex(1_790_000_000), hash: ZERO, parentHash: ZERO, transactions: [], gasLimit: "0x1", gasUsed: "0x1", size: "0x1", difficulty: "0x0", nonce: "0x0" },
    eth_getTransactionByHash: { hash: TX, from, to: t.to, input: t.data, value: toHex(t.value), nonce: "0x0", gas: "0x1", gasPrice: "0x1", type: "0x0", blockNumber: "0x1", blockHash: ZERO, transactionIndex: "0x0", v: "0x0", r: "0x0", s: "0x0" },
    eth_getTransactionReceipt: { transactionHash: TX, status: "0x1", from, to: t.to, logs: [log], blockNumber: "0x1", blockHash: ZERO, transactionIndex: "0x0", gasUsed: "0x1", cumulativeGasUsed: "0x1", effectiveGasPrice: "0x1", type: "0x0", contractAddress: null, logsBloom: "0x" } } };
}
