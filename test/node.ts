// A small JSON-RPC node with fixed answers, so the tests need no network.
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

export async function node(answers: Record<string, unknown | ((params: any[]) => unknown)>) {
  const calls: string[] = [];
  const s = createServer((q, r) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", () => {
    const j = JSON.parse(b), a = answers[j.method]; calls.push(j.method);
    r.setHeader("content-type", "application/json");
    r.end(JSON.stringify({ jsonrpc: "2.0", id: j.id, ...(a === undefined ? { error: { code: -32601, message: `no ${j.method}` } } : { result: typeof a === "function" ? a(j.params) : a }) }));
  }); }).listen(0, "127.0.0.1");
  await new Promise((f) => s.once("listening", f));
  return { url: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, calls, close: () => s.close() };
}
