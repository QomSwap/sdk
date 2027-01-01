# QomSwap SDK

Public contract addresses, ABIs, token list, and TypeScript SDK for **QomSwap**, the native decentralized exchange on **QOM Chain**. QomSwap provides token swaps and liquidity pools using a constant-product automated market maker, together with tools for post-quantum security.

**QOM Chain uses EVM chain ID `33303` (`0x8217`). It is a separate network from QL1, which uses chain ID `766`. Always check the chain ID before reading or sending transactions.**

This repository contains integration data and code only. The SDK reads public chain data and builds unsigned transactions; it never stores private keys, signs messages, or sends transactions.

## Contents

- [addresses/qom-chain-33303.json](addresses/qom-chain-33303.json): network metadata and verified contract addresses.
- [abis/](abis/): standard JSON contract interfaces.
- [tokenlist/qomswap.tokenlist.json](tokenlist/qomswap.tokenlist.json): Uniswap-compatible token list.
- [sdk/](sdk/): TypeScript SDK built on [viem](https://viem.sh).

## Network

| Setting | Value |
| --- | --- |
| Network | QOM Chain |
| EVM chain ID | `33303` (`0x8217`) |
| Cosmos chain ID | `qom_33303-1` |
| Native currency | QOMX, 18 decimals |
| Primary RPC | [https://evm.qomswap.io](https://evm.qomswap.io) |
| Fallback RPC | [https://rpc.qomx.io](https://rpc.qomx.io) |
| Explorer | [QOM Scan](https://scan.qomx.io) |
| Chainlist | [QOM Chain on Chainlist](https://chainlist.org/chain/33303) |

Network fees are paid in QOMX. Each `eth_getLogs` request can cover at most **10,000 blocks**. Split larger indexing jobs into smaller ranges; the SDK uses 9,000-block windows by default.

## Contracts

Machine-readable data is available in [addresses/qom-chain-33303.json](addresses/qom-chain-33303.json).

| Contract | Address | ABI |
| --- | --- | --- |
| QomSwap factory | [`0x35e759b084d97919138Ac8CbC8182fE68dcf69c3`](https://scan.qomx.io/address/0x35e759b084d97919138Ac8CbC8182fE68dcf69c3) | [UniswapV2Factory.json](abis/UniswapV2Factory.json) |
| QomSwap router | [`0x6d114d36F04941dCf5dD26445AB975bf7A4f1A34`](https://scan.qomx.io/address/0x6d114d36F04941dCf5dD26445AB975bf7A4f1A34) | [UniswapV2Router02.json](abis/UniswapV2Router02.json) |
| QOM Name Registry | [`0xDD00d301083Dd1C028Dfe2300633a7d3f1C61A8A`](https://scan.qomx.io/address/0xDD00d301083Dd1C028Dfe2300633a7d3f1C61A8A) | [QomNameRegistry.json](abis/QomNameRegistry.json) |
| Session Keys (v3) | [`0x837e3a403bed036a7D1Aef415cC2a1452426ab14`](https://scan.qomx.io/address/0x837e3a403bed036a7D1Aef415cC2a1452426ab14) | [SessionKeys.json](abis/SessionKeys.json) |
| Quantum Lockbox v1 | [`0x0ac10C61C5Dae53FdFcC627A5Cc60b268C142aE6`](https://scan.qomx.io/address/0x0ac10C61C5Dae53FdFcC627A5Cc60b268C142aE6) | [Lockbox.json](abis/Lockbox.json) |
| Sentinel Multisig v2 factory | [`0xE4acF2d5d114823478fC65D4E63eE512B2646057`](https://scan.qomx.io/address/0xE4acF2d5d114823478fC65D4E63eE512B2646057) | [SentinelMultisigV2Factory.json](abis/SentinelMultisigV2Factory.json) |
| Sentinel Multisig v2 implementation | [`0x2a97a0eB230761235C5F861F329ED0e722b3970E`](https://scan.qomx.io/address/0x2a97a0eB230761235C5F861F329ED0e722b3970E) | [SentinelMultisigV2.json](abis/SentinelMultisigV2.json) |
| Quantum Inheritance factory | [`0x008e27E4eE5B8f661d37170A7C3C54899Cd2B1A0`](https://scan.qomx.io/address/0x008e27E4eE5B8f661d37170A7C3C54899Cd2B1A0) | [InheritanceFactory.json](abis/InheritanceFactory.json) |
| Quantum Inheritance implementation | [`0xF445204F050Dc06B44C92a9A17DaE7272ce0Ec87`](https://scan.qomx.io/address/0xF445204F050Dc06B44C92a9A17DaE7272ce0Ec87) | [InheritanceVault.json](abis/InheritanceVault.json) |
| Quantum Attestations | [`0x132bD376bcccF4448411E48BB9c538F144FA0222`](https://scan.qomx.io/address/0x132bD376bcccF4448411E48BB9c538F144FA0222) | [QuantumAttestations.json](abis/QuantumAttestations.json) |
| Bot Wallet factory | [`0xD3dfe82eBE01430972127e96AaaE4853DC41C4B4`](https://scan.qomx.io/address/0xD3dfe82eBE01430972127e96AaaE4853DC41C4B4) | [BotWalletFactory.json](abis/BotWalletFactory.json) |
| Bot Wallet implementation | [`0xAbADcf99FdF2cFc73bf818681F4Cd085E3aB0d83`](https://scan.qomx.io/address/0xAbADcf99FdF2cFc73bf818681F4Cd085E3aB0d83) | [BotWallet.json](abis/BotWallet.json) |
| Limit Orders | [`0x0BA02E0E13E45129375cfFF58df822146A25f11b`](https://scan.qomx.io/address/0x0BA02E0E13E45129375cfFF58df822146A25f11b) | — |
| Auto-Buy | [`0x040f8b5DF9d05cFf15fE9507975aC8fB873B9516`](https://scan.qomx.io/address/0x040f8b5DF9d05cFf15fE9507975aC8fB873B9516) | — |
| Quantum Launchpad bonding curve | [`0x082c612D31f775D5aD5A66d24Bc7496a6c688861`](https://scan.qomx.io/address/0x082c612D31f775D5aD5A66d24Bc7496a6c688861) | — |
| Quantum Escrow | [`0x9015AE3f70172d524e0946878C374E1b9BdE385E`](https://scan.qomx.io/address/0x9015AE3f70172d524e0946878C374E1b9BdE385E) | [QuantumEscrow.json](abis/QuantumEscrow.json) |
| OTC Swap | [`0x8b2Fa74D1dfffE0a332a13FEfd74534eAA6e2181`](https://scan.qomx.io/address/0x8b2Fa74D1dfffE0a332a13FEfd74534eAA6e2181) | [QuantumOtcSwap.json](abis/QuantumOtcSwap.json) |

Implementation addresses are the templates cloned by their factories. Applications should create and interact with user vaults through the corresponding factory.

### Precompiles

| Precompile | Address | Interface |
| --- | --- | --- |
| ML-DSA-87 verifier (`0x0401`) | [`0x0000000000000000000000000000000000000401`](https://scan.qomx.io/address/0x0000000000000000000000000000000000000401) | Raw bytes; no JSON ABI |
| Quantum Vault (`0x0402`) | [`0x0000000000000000000000000000000000000402`](https://scan.qomx.io/address/0x0000000000000000000000000000000000000402) | [QuantumVault.json](abis/QuantumVault.json) |

### Exchange parameters

- Factory start block: `106407`.
- Pair init code hash: `0xea9ec5ad6d7263320113bc72e1b0e0cf22c557352f2961b7fd3d5761bc81149c`.
- Swap fee: **0.30% per hop**, subject to integer rounding.
- Pair discovery: enumerate `allPairsLength()` and `allPairs(uint256)`, call `getPair(address,address)`, or index `PairCreated` events from block `106407`.

> **Important:** Use **QOMX** (`0xD4949664cD82660AaE99bEdc034a0deA8A0bd517`) directly in all swap paths. QOMX is the ERC-20 interface to the native currency, and both interfaces reflect the same balance. The router's `WETH()` function returns a separate, unused wrapper. Do not use that wrapper or treat it as QOMX. Approve the router for QOMX and call the token-to-token swap functions with a transaction value of zero.

The ABIs in this repository cover integrations and omit some administrative functions. Additional verified interfaces are available on [QOM Scan](https://scan.qomx.io) and the [QomSwap contracts page](https://www.qomswap.io/contracts).

## Tokens and pairs

| Token | On-chain symbol | Decimals | Address |
| --- | --- | --- | --- |
| QOMX | `QOMX` | 18 | [`0xD4949664cD82660AaE99bEdc034a0deA8A0bd517`](https://scan.qomx.io/address/0xD4949664cD82660AaE99bEdc034a0deA8A0bd517) |
| Staked QOMX | `stQOMX` | 18 | [`0xB81D73C9F3B25c2807De43CB7B74f087bF1FDce3`](https://scan.qomx.io/address/0xB81D73C9F3B25c2807De43CB7B74f087bF1FDce3) |
| Q Stablecoin | `Q` | 6 | [`0xd53D9f937537262F78AEC261785D731E9E829138`](https://scan.qomx.io/address/0xd53D9f937537262F78AEC261785D731E9E829138) |
| Qomswap | `QSWAP` | 18 | [`0x167B8EEa92BCC02ccb386647A02F59AfeE8066AC`](https://scan.qomx.io/address/0x167B8EEa92BCC02ccb386647A02F59AfeE8066AC) |
| Qubit | `QBIT` | 18 | [`0x239743d34aB142c7873432E012c4845A97B93ff9`](https://scan.qomx.io/address/0x239743d34aB142c7873432E012c4845A97B93ff9) |
| Shiba Predator | `QOM` | 18 | [`0x8A58c9d2190ca55328FdDa2658c410E877FC9724`](https://scan.qomx.io/address/0x8A58c9d2190ca55328FdDa2658c410E877FC9724) |
| A Hunters Dream | `CAW` | 18 | [`0x54b93C6988cb32a824d4fa9514dD5B07a7Ab8f07`](https://scan.qomx.io/address/0x54b93C6988cb32a824d4fa9514dD5B07a7Ab8f07) |
| Stratton Surge | `STRAT` | 18 | [`0x50ff8f468a55E06a2FFe0B8d8e560d60605506b9`](https://scan.qomx.io/address/0x50ff8f468a55E06a2FFe0B8d8e560d60605506b9) |

Shiba Predator reports the on-chain symbol `QOM`. QomSwap displays it as **Shiba Predator (QOM)** to avoid confusion with the network. Identify tokens by chain ID and contract address, not by symbol.

| Pair | Address |
| --- | --- |
| QOMX / Q | [`0x53578385cAb6BA7563F8BB493C1D4bfB63b5bc7B`](https://scan.qomx.io/address/0x53578385cAb6BA7563F8BB493C1D4bfB63b5bc7B) |
| QSWAP / QOMX | [`0x675Da1Ee22E309F0541f89fDC975618B9149BaAC`](https://scan.qomx.io/address/0x675Da1Ee22E309F0541f89fDC975618B9149BaAC) |
| stQOMX / QOMX | [`0x0ab58DF7533bE9f132525043c061a9022aC2c683`](https://scan.qomx.io/address/0x0ab58DF7533bE9f132525043c061a9022aC2c683) |
| QBIT / QOMX | [`0x46E717Ab6bcc64f5cA2f78cFA6cbef249E2F8B9F`](https://scan.qomx.io/address/0x46E717Ab6bcc64f5cA2f78cFA6cbef249E2F8B9F) |
| CAW / QOMX | [`0x8ad72acedA0033aa333DCaCB30Def2aeCFa98DF2`](https://scan.qomx.io/address/0x8ad72acedA0033aa333DCaCB30Def2aeCFa98DF2) |
| STRAT / QOMX | [`0x54Cb1d3b9Bb885Dc0E10d3ca2969DCae48747251`](https://scan.qomx.io/address/0x54Cb1d3b9Bb885Dc0E10d3ca2969DCae48747251) |
| Shiba Predator / QOMX | [`0xf68B69CC0dc228114e5D58c031ccEE886059B86e`](https://scan.qomx.io/address/0xf68B69CC0dc228114e5D58c031ccEE886059B86e) |

## Token list

[tokenlist/qomswap.tokenlist.json](tokenlist/qomswap.tokenlist.json) follows the [Uniswap Token Lists](https://github.com/Uniswap/token-lists) schema. Every entry uses `chainId: 33303`, an EIP-55 checksummed address, on-chain token metadata, and an HTTPS logo.

After this repository is added to GitHub, the token list URL has the following form:

```text
https://raw.githubusercontent.com/<organization>/<repository>/main/tokenlist/qomswap.tokenlist.json
```

Use the raw file URL, because wallets and indexers need JSON rather than the GitHub file page. The same file can also be served from any HTTPS host.

Read the list locally from the repository root:

```ts
import { readFile } from "node:fs/promises";

const list = JSON.parse(await readFile("./tokenlist/qomswap.tokenlist.json", "utf8"));
const qomTokens = list.tokens.filter((token: { chainId: number }) => token.chainId === 33303);

const q = qomTokens.find((token: { symbol: string }) => token.symbol === "Q");
console.log(q?.address, q?.decimals); // Q has 6 decimals
```

Or fetch it from your hosted URL:

```js
const response = await fetch(tokenListUrl);
if (!response.ok) throw new Error("Token list request failed: " + response.status);
const { tokens } = await response.json();
```

The SDK also exports the same token metadata as `tokens` and individual addresses as `tokenAddresses`.

## TypeScript SDK quick start

Requires Node.js 18 or later. From the repository root:

```sh
cd sdk
npm install
npm run typecheck
npm run build
```

To use the SDK from another application in a sibling directory:

```sh
npm install /path/to/qomswap-sdk/sdk viem
```

The JSON address, ABI, and token-list files can be used without installing any dependencies. If you use only those files, viem is not required. The TypeScript SDK declares viem as an optional peer dependency for that reason; install viem when importing SDK code.

### Connect to QOM Chain

```ts
import { createPublicClient, fallback, http, formatUnits } from "viem";
import {
  assertQomChain,
  createQomPublicClient,
  qomChain,
  QOM_FALLBACK_RPC_URL,
  QOM_RPC_URL,
  readBalance,
  tokenAddresses,
} from "qomswap-sdk";

// Uses the primary RPC and falls back automatically.
const client = createQomPublicClient();
await assertQomChain(client);

// Equivalent client configured directly with viem.
const manualClient = createPublicClient({
  chain: qomChain,
  transport: fallback([http(QOM_RPC_URL), http(QOM_FALLBACK_RPC_URL)]),
});

const account = "0x0000000000000000000000000000000000000000";
const balance = await readBalance(manualClient, tokenAddresses.q, account);
console.log(formatUnits(balance, 6), "Q");
```

To add the network to an EIP-1193 wallet, send `wallet_addEthereumChain` with `qomAddChainParameter`.

### Quote and prepare a swap

```ts
import { formatUnits, parseUnits, type Address } from "viem";
import {
  assertQomChain,
  buildApprovalTransaction,
  buildSwapPath,
  buildSwapTransaction,
  computePairAddress,
  createQomPublicClient,
  getQuote,
  readPool,
  tokenAddresses,
} from "qomswap-sdk";

const client = createQomPublicClient();
await assertQomChain(client);

const account: Address = "0x1111111111111111111111111111111111111111"; // Replace with the user's address
const amountIn = parseUnits("100", 18); // 100 QOMX
const path = buildSwapPath(tokenAddresses.qomx, tokenAddresses.q);
const quote = await getQuote(client, amountIn, path);
console.log(formatUnits(quote.amountOut, 6), "Q");

// Another token pair can route through QOMX:
const multiHop = buildSwapPath(tokenAddresses.q, tokenAddresses.qswap, true);
console.log(multiHop);

const pool = await readPool(client, computePairAddress(tokenAddresses.qomx, tokenAddresses.q));
console.log(pool.reserve0, pool.reserve1);

// These are unsigned transaction objects: { to, data, value }.
const approval = buildApprovalTransaction(tokenAddresses.qomx, amountIn);
const swap = buildSwapTransaction({
  quote,
  recipient: account,
  slippageBps: 50, // 0.50%
  deadline: BigInt(Math.floor(Date.now() / 1000) + 20 * 60),
});
console.log(approval, swap);
```

Wait for the approval to confirm before submitting the swap, and refresh the quote if the price has changed. For tokens that deduct a fee on transfer, set `supportsFeeOnTransfer: true` and provide `minimumReceived` as the minimum amount after that fee. `findSwapPath` selects a direct pair or a route through QOMX.

### Session Keys and Quantum Vault

```ts
import type { Address, Hex } from "viem";
import {
  buildCloseSessionTransaction,
  contracts,
  createQomPublicClient,
  precompiles,
  quantumVaultAbi,
  readQuantumPubkey,
  readSessionStatus,
  sessionKeysAbi,
  verifyMlDsa87,
} from "qomswap-sdk";

const client = createQomPublicClient();
const account: Address = "0x1111111111111111111111111111111111111111"; // Replace with the user's account

// Read the ML-DSA-87 public key linked to an account at 0x0402.
const key = await readQuantumPubkey(client, account);
console.log(key.active, key.pubkey);

// Equivalent direct contract read.
const registered = await client.readContract({
  address: precompiles.quantumVault,
  abi: quantumVaultAbi,
  functionName: "isRegistered",
  args: [account],
});

// Read the user's most recent 20 sessions, including expiry and remaining limits.
const sessions = await readSessionStatus(client, account);
console.log(sessions.status, sessions.total, sessions.sessions);

// Direct Session Keys read.
const sessionIds = await client.readContract({
  address: contracts.sessionKeys,
  abi: sessionKeysAbi,
  functionName: "sessionsOf",
  args: [account],
});
if (sessionIds[0] !== undefined) {
  const closeRequest = buildCloseSessionTransaction(sessionIds[0]);
  console.log(closeRequest); // Unsigned; only the authorized account can close it.
}

async function checkSignature(message: Hex, publicKey: Hex, signature: Hex) {
  return verifyMlDsa87(client, message, publicKey, signature);
}
```

The ML-DSA-87 verifier at `0x0401` has no JSON ABI. Its raw input is `message || publicKey || signature`, where the public key is 2,592 bytes and the signature is 4,627 bytes. A successful verification returns a 32-byte word equal to 1. If an RPC request fails, `verifyMlDsa87` throws rather than treating the result as a signature decision.

An account without a linked Quantum Vault key returns an empty public key and `active: false`. Session Keys currently use secp256k1 keys with limits on spending and duration; they are separate from ML-DSA-87 keys. The SDK also exports helpers for reading Quantum Attestations and Bot Wallets.

### Index events

```ts
import { FACTORY_START_BLOCK, contracts, createQomPublicClient, getLogsWindowed, uniswapV2FactoryAbi } from "qomswap-sdk";

const client = createQomPublicClient();
const pairCreated = uniswapV2FactoryAbi.find(
  (item) => item.type === "event" && item.name === "PairCreated",
);
if (pairCreated) {
  const logs = await getLogsWindowed(client, {
    address: contracts.factory,
    event: pairCreated,
    fromBlock: FACTORY_START_BLOCK,
    toBlock: FACTORY_START_BLOCK + 9_999n,
  });
  console.log(logs);
}
```

Other languages can read the files in [abis/](abis/) directly. For example, Uniswap V2 `PairCreated`, `Swap`, `Sync`, `Mint`, and `Burn` use their standard event signatures.

## Ecosystem and contact

| Resource | Link |
| --- | --- |
| QomSwap | [www.qomswap.io](https://www.qomswap.io) |
| QOM Hub | [qomhub.io](https://qomhub.io) |
| QOM Stake | [stake.qomhub.io](https://stake.qomhub.io) |
| Quantum Launchpad | [launch.qomhub.io](https://launch.qomhub.io) |
| Documentation | [docs.qomhub.io](https://docs.qomhub.io) |
| QOM Chain | [www.qomx.io](https://www.qomx.io) |
| Quantum Vault | [vault.qomx.io](https://vault.qomx.io) |
| Validators | [validator.qomx.io](https://validator.qomx.io) |
| Quantum Challenge | [hack.qomx.io](https://hack.qomx.io) |
| X | [@qomswapdex](https://x.com/qomswapdex) |
| Telegram | [t.me/qomswap](https://t.me/qomswap) |
| Email | [team@qomswap.io](mailto:team@qomswap.io) |

## License

[MIT](LICENSE). Copyright (c) 2027 QomSwap.
