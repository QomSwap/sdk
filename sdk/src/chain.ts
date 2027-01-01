import {
  createPublicClient,
  defineChain,
  fallback,
  http,
  type AbiEvent,
  type Address,
  type Chain,
  type PublicClient,
} from "viem";

export const QOM_CHAIN_ID = 33303;
export const QOM_CHAIN_ID_HEX = "0x8217";
export const QOM_COSMOS_CHAIN_ID = "qom_33303-1";
export const QOM_RPC_URL = "https://evm.qomswap.io";
export const QOM_FALLBACK_RPC_URL = "https://rpc.qomx.io";
export const QOM_RPC_URLS = {
  primary: QOM_RPC_URL,
  fallback: QOM_FALLBACK_RPC_URL,
} as const;
export const QOM_EXPLORER_URL = "https://scan.qomx.io";
export const QOM_CHAINLIST_URL = "https://chainlist.org/chain/33303";
/** Maximum inclusive number of blocks in one eth_getLogs request. */
export const MAX_LOG_BLOCKS = 10_000n;

/** QOM Chain (33303). This is a different network from QL1 (766). */
export const qomChain: Chain & { id: typeof QOM_CHAIN_ID } = defineChain({
  id: QOM_CHAIN_ID,
  name: "QOM Chain",
  nativeCurrency: { name: "QOMX", symbol: "QOMX", decimals: 18 },
  rpcUrls: {
    default: { http: [QOM_RPC_URL, QOM_FALLBACK_RPC_URL] },
  },
  blockExplorers: {
    default: { name: "QOM Scan", url: QOM_EXPLORER_URL },
  },
});

/** Parameters for a wallet's wallet_addEthereumChain request. */
export const qomAddChainParameter = {
  chainId: QOM_CHAIN_ID_HEX,
  chainName: "QOM Chain",
  nativeCurrency: { name: "QOMX", symbol: "QOMX", decimals: 18 },
  rpcUrls: [QOM_RPC_URL, QOM_FALLBACK_RPC_URL],
  blockExplorerUrls: [QOM_EXPLORER_URL],
} as const;

export function explorerAddress(address: string): string {
  return `${QOM_EXPLORER_URL}/address/${address}`;
}

export function explorerTx(hash: string): string {
  return QOM_EXPLORER_URL + "/tx/" + hash;
}

/** Creates a read-only client. By default, the fallback RPC is used if the primary fails. */
export function createQomPublicClient(rpcUrl?: string): PublicClient {
  return createPublicClient({
    chain: qomChain,
    transport: rpcUrl
      ? http(rpcUrl)
      : fallback([http(QOM_RPC_URLS.primary), http(QOM_RPC_URLS.fallback)]),
  });
}

export async function assertQomChain(client: PublicClient): Promise<void> {
  const chainId = await client.getChainId();
  if (chainId !== QOM_CHAIN_ID) {
    throw new Error("Expected QOM Chain 33303, received chain " + String(chainId) + ".");
  }
}

/** Inclusive block ranges, each containing at most 10,000 blocks. */
export function* logBlockRanges(
  fromBlock: bigint,
  toBlock: bigint,
  window: bigint = 9_000n,
): Generator<{ fromBlock: bigint; toBlock: bigint }> {
  if (window < 1n || window > MAX_LOG_BLOCKS) {
    throw new Error("Log window must contain between 1 and 10,000 blocks.");
  }
  if (fromBlock < 0n || toBlock < fromBlock) {
    throw new Error("Invalid block range.");
  }
  for (let start = fromBlock; start <= toBlock; start += window) {
    const end = start + window - 1n;
    yield { fromBlock: start, toBlock: end < toBlock ? end : toBlock };
  }
}

/** Reads event logs in sequential windows and throws if any request fails. */
export async function getLogsWindowed(
  client: PublicClient,
  filter: { address: Address; event: AbiEvent; fromBlock: bigint; toBlock: bigint },
) {
  const logs = [];
  for (const range of logBlockRanges(filter.fromBlock, filter.toBlock)) {
    const page = await client.getLogs({
      address: filter.address,
      event: filter.event,
      fromBlock: range.fromBlock,
      toBlock: range.toBlock,
    });
    logs.push(...page);
  }
  return logs;
}
