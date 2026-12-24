import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { decodeFunctionData, encodeAbiParameters, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { abi, MULTICALL3, prove, unseal } from "whispay-nocturne";
import { server, type Limits } from "../src/server.ts";
import { node } from "./node.ts";
import { me, payment, TX } from "./payment.ts";

const open = async (url: string, limits?: Limits) => {
  const [a, b] = InMemoryTransport.createLinkedPair(), c = new Client({ name: "test", version: "1" });
  await Promise.all([server(url, url, limits).connect(a), c.connect(b)]);
  return { c, call: async (name: string, args: Record<string, unknown>) => { const r = (await c.callTool({ name, arguments: args })) as { isError?: boolean; content: { text: string }[] }; return { error: !!r.isError, text: r.content[0].text, get data() { return JSON.parse(r.content[0].text); } }; } };
};

test("no tool asks for a key, and only one tool writes", async () => {
  const { c } = await open("http://127.0.0.1:1"), { tools } = await c.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["add_to_index", "check_address", "find_whispay_address", "finish_usdg_payment", "make_payment_request", "payment_status", "prepare_eth_batch", "prepare_eth_payment", "prepare_usdg_payment", "read_payment", "read_payment_request", "verify_proof"]);
  assert.deepEqual(tools.filter((t) => !t.annotations?.readOnlyHint).map((t) => t.name), ["add_to_index"]);
  assert.doesNotMatch(JSON.stringify(tools.map((t) => t.inputSchema)), /key|seed|secret/i);
});
test("prepares an ETH payment, reads it and checks its proof", async () => {
  const x = payment(), n = await node({ ...x.answers, eth_call: encodeAbiParameters([{ type: "bytes" }], [me.raw as Hex]) }), { call } = await open(n.url);
  try {
    const pay = (await call("prepare_eth_payment", { to: me.address, amount: "0.01" })).data;
    assert.equal(pay.transaction.to, MULTICALL3); assert.equal(BigInt(pay.transaction.value), 10n ** 16n); assert.equal(pay.transaction.chainId, 4663);
    assert.equal((await call("find_whispay_address", { address: MULTICALL3 })).data.whispay, me.address);
    assert.deepEqual((await call("read_payment", { tx: TX })).data.payments, [{ oneTimeAddress: x.p.stealth, usdg: "0", eth: "0.01" }]);
    assert.equal((await call("verify_proof", { proof: JSON.stringify(prove(me, unseal(me, x.p)!, TX, "Auditor")) })).data.valid, true);
  } finally { n.close(); }
});
test("bad input gives an error, not a payment", async () => {
  const n = await node({ eth_chainId: "0x1237", eth_call: encodeAbiParameters([{ type: "bytes" }], ["0x"]) }), { call } = await open(n.url);
  try {
    for (const args of [{ to: "whisp1abc", amount: "1" }, { to: me.address, amount: "0" }, { to: me.address, amount: "1e3" }, { to: MULTICALL3, amount: "1" }]) assert.ok((await call("prepare_eth_payment", args)).error, JSON.stringify(args));
    assert.ok((await call("verify_proof", { proof: "{}" })).error);
    assert.ok((await call("read_payment", { tx: "0x12" })).error);
  } finally { n.close(); }
});
test("a payment request gives the same values back", async () => {
  const { call } = await open("http://127.0.0.1:1"), r = { address: me.address, asset: "USDG", amount: "25.5", memo: "Invoice 12" };
  const { link } = (await call("make_payment_request", r)).data;
  assert.deepEqual((await call("read_payment_request", { link })).data, r);
  assert.ok((await call("make_payment_request", { address: me.address, amount: "1" })).error); assert.ok((await call("read_payment_request", { link: "https://example.com" })).error);
});
test("a USDG payment needs the signature of the sender", async () => {
  const { call } = await open("http://127.0.0.1:1"), alice = privateKeyToAccount(`0x${"22".repeat(32)}`), eve = privateKeyToAccount(`0x${"33".repeat(32)}`);
  const step = (await call("prepare_usdg_payment", { from: alice.address, to: me.address, amount: "25.5", memo: "Rent" })).data;
  assert.equal(step.typedData.message.value, "25500000"); assert.equal(step.typedData.message.to, step.oneTimeAddress);
  assert.match((await call("finish_usdg_payment", { id: step.id, signature: await eve.signTypedData(step.typedData) })).text, /not from the address/);
  const { transaction: t } = (await call("finish_usdg_payment", { id: step.id, signature: await alice.signTypedData(step.typedData) })).data;
  assert.equal(t.to, MULTICALL3); assert.equal(BigInt(t.value), 20_000_000_000_000n);
  const [calls] = decodeFunctionData({ abi, data: t.data }).args as unknown as [{ callData: Hex }[]], pay = decodeFunctionData({ abi, data: calls[0].callData });
  assert.equal(pay.functionName, "transferWithAuthorization"); assert.deepEqual(pay.args!.slice(0, 3), [alice.address, step.oneTimeAddress, 25_500_000n]);
  assert.match((await call("finish_usdg_payment", { id: "0x12", signature: `0x${"1".repeat(130)}` })).text, /unknown or expired/);
});
test("shows the status of a transaction, and a node failure stays an error", async () => {
  const { answers: a } = payment(), status = async (x: Record<string, unknown>) => { const n = await node({ ...a, eth_blockNumber: "0x5", ...x }); try { return await (await open(n.url)).call("payment_status", { tx: TX }); } finally { n.close(); } };
  assert.deepEqual((await status({})).data, { tx: TX, status: "success", block: 1, confirmations: 5 });
  assert.equal((await status({ eth_getTransactionReceipt: { ...a.eth_getTransactionReceipt, status: "0x0" } })).data.status, "failed");
  assert.equal((await status({ eth_getTransactionReceipt: null })).data.status, "pending");
  assert.equal((await status({ eth_getTransactionReceipt: null, eth_getTransactionByHash: null })).data.status, "not_found");
  assert.ok((await status({ eth_getTransactionReceipt: undefined })).error);
});
test("an amount above the limit is refused, and a wrong limit stops the server", async () => {
  const { call } = await open("http://127.0.0.1:1", { ETH: "0.05", USDG: "100" }), to = me.address, from = MULTICALL3;
  assert.ok(!(await call("prepare_eth_payment", { to, amount: "0.05" })).error); assert.match((await call("prepare_eth_payment", { to, amount: "0.050000000000000001" })).text, /limit of 0.05 ETH/);
  assert.ok(!(await call("prepare_usdg_payment", { from, to, amount: "100" })).error); assert.match((await call("prepare_usdg_payment", { from, to, amount: "100.000001" })).text, /limit of 100 USDG/);
  for (const bad of ["", "ten", "-1", "1e3", "0.0000001"]) assert.throws(() => server("http://127.0.0.1:1", "", { USDG: bad }), /limit is not/, bad);
});
test("a batch holds each payment, and the limit applies to the total", async () => {
  const { call } = await open("http://127.0.0.1:1", { ETH: "0.05" }), to = me.address, r = (await call("prepare_eth_batch", { payments: [{ to, amount: "0.02" }, { to, amount: "0.03", memo: "Two" }] })).data;
  assert.equal(BigInt(r.transaction.value), 5n * 10n ** 16n); assert.equal(r.total, "0.05 ETH"); assert.equal(new Set(r.payments.map((p: any) => p.oneTimeAddress)).size, 2);
  assert.match((await call("prepare_eth_batch", { payments: [{ to, amount: "0.03" }, { to, amount: "0.03" }] })).text, /limit of 0.05 ETH/);
  assert.ok((await call("prepare_eth_batch", { payments: [] })).error); assert.ok((await call("prepare_eth_batch", { payments: [{ to, amount: "0.01" }, { to: "whisp1abc", amount: "0.01" }] })).error);
});
