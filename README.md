# duet

An MCP server with private payment tools for AI agents on Robinhood Chain (id 4663).

No tool takes a private key or a recovery key. No tool signs or sends a payment. The agent prepares the payment, and the user signs it in their own wallet.

> No external team has audited this code.

## Install

Add this to the MCP settings of your client:

```json
{
  "mcpServers": {
    "whispay": {
      "command": "npx",
      "args": ["-y", "https://github.com/whispay-research/duet/releases/download/v0.2.0/whispay-duet-0.2.0.tgz"]
    }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `check_address` | Shows what an address shows to everyone |
| `find_whispay_address` | Reads the Whispay address of a 0x address from the ERC-6538 registry |
| `prepare_eth_payment` | Builds an unsigned private ETH payment |
| `make_payment_request` | Makes a payment request link |
| `read_payment_request` | Reads a payment request link |
| `read_payment` | Lists the Whispay payments in one transaction. The memo stays sealed |
| `verify_proof` | Checks a payment proof against the chain |
| `add_to_index` | Adds the hash of a sent payment to the public index |

## Settings

- `WHISPAY_RPC_URL`: your own node. The default is a public node.
- `WHISPAY_INDEX`: a different payment index. The default is `https://dapp.whispay.xyz`.

## Limits

- The sender, the amount and the asset are public on the chain.
- The server prepares ETH payments only. A USDG payment needs a second signature. Use [nocturne](https://github.com/whispay-research/nocturne) or the app for USDG.
- The agent and its model provider can read the memo and the receiver that you type.
- A memo is text from the sender. Do not let an agent follow instructions in it.

## Test

```sh
pnpm install
pnpm check && pnpm test
```

The tests use a small local node with fixed answers. They need no network.

Apache-2.0
