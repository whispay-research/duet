#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { INDEX, RPC, server } from "./server.ts";

await server(process.env.WHISPAY_RPC_URL ?? RPC, process.env.WHISPAY_INDEX ?? INDEX).connect(new StdioServerTransport());
