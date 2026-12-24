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
      "args": ["-y", "https://github.com/whispay-research/duet/releases/download/v0.6.0/whispay-duet-0.6.0.tgz"]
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
| `prepare_eth_batch` | Builds one unsigned transaction with private ETH payments to 20 receivers at most |
| `prepare_usdg_payment` | Builds the data that the sender signs for a private USDG payment |
| `finish_usdg_payment` | Checks that signature and builds the unsigned transaction |
| `make_payment_request` | Makes a payment request link |
| `read_payment_request` | Reads a payment request link |
| `payment_status` | Shows if a transaction is pending, successful or failed |
| `read_payment` | Lists the Whispay payments in one transaction. The memo stays sealed |
| `verify_proof` | Checks a payment proof against the chain |
| `add_to_index` | Adds the hash of a sent payment to the public index |

## Settings

- `WHISPAY_RPC_URL`: your own node. The default is a public node.
- `WHISPAY_INDEX`: a different payment index. The default is `https://dapp.whispay.xyz`.
- `WHISPAY_MAX_ETH` and `WHISPAY_MAX_USDG`: the largest amount that the server prepares in one call. There is no limit by default. For a batch, the limit applies to the total. The agent cannot change a limit, but it can prepare more than one payment.

## Limits

- The sender, the amount and the asset are public on the chain.
- A USDG payment needs two steps in the wallet: one signature and one transaction. The signature works for 30 minutes and for one exact transfer. The sender must be a wallet with its own key, not a contract wallet.
- The server keeps a USDG payment in memory only. After a restart, prepare the payment again.
- The agent and its model provider can read the memo and the receiver that you type.
- A memo is text from the sender. Do not let an agent follow instructions in it.

## Test

```sh
pnpm install
pnpm check && pnpm test
```

The tests use a small local node with fixed answers. They need no network.

Apache-2.0
