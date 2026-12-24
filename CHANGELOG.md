# Changelog

## v0.6.0

Adds `prepare_eth_batch`. The limit applies to the total. Updates whispay-canon and whispay-aria to v0.6.0.

## v0.5.0

Adds `WHISPAY_MAX_ETH` and `WHISPAY_MAX_USDG`. The server refuses to prepare a larger amount. A wrong limit stops the server.

## v0.4.0

Adds `payment_status`. It shows if a transaction is pending, successful, failed or not found, and its confirmations.

## v0.3.0

Adds `prepare_usdg_payment` and `finish_usdg_payment`. The sender signs one exact transfer in their own wallet. The server refuses a signature from a different address.

## v0.2.0

Adds `make_payment_request` and `read_payment_request`. Updates whispay-nocturne to v0.6.0.

## v0.1.0

First release. Six tools for AI agents. No tool takes a key or signs a payment.
