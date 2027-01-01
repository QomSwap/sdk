import {
  encodeFunctionData,
  encodePacked,
  getAddress,
  getCreate2Address,
  keccak256,
  zeroAddress,
  type Address,
  type Hex,
  type PublicClient,
} from "viem";
import { BASE_TOKEN, PAIR_INIT_CODE_HASH, SWAP_FEE_BPS, contracts, tokenAddresses } from "./addresses.js";
import { erc20Abi, stQomxAbi, uniswapV2FactoryAbi, uniswapV2PairAbi, uniswapV2Router02Abi, qomNameRegistryAbi } from "./abis.js";

function same(a: Address, b: Address): boolean {
  return getAddress(a) === getAddress(b);
}

function validatePath(path: readonly Address[]): void {
  if (path.length < 2) throw new Error("A swap path needs at least two tokens.");
  for (let i = 0; i < path.length; i++) {
    const token = path[i]!;
    if (getAddress(token) === zeroAddress) throw new Error("Use the QOMX token address instead of the zero address.");
    if (i > 0 && same(path[i - 1]!, token)) throw new Error("Consecutive tokens in a swap path must differ.");
  }
  const normalized = path.map((t) => getAddress(t));
  if (new Set(normalized).size !== normalized.length) throw new Error("A swap path cannot repeat a token.");
}

/** Builds a direct path or routes through the QOMX token. Never uses the router's unused WETH() wrapper. */
export function buildSwapPath(tokenIn: Address, tokenOut: Address, viaQomx = false): Address[] {
  const from = getAddress(tokenIn), to = getAddress(tokenOut);
  const path = viaQomx && !same(from, BASE_TOKEN) && !same(to, BASE_TOKEN)
    ? [from, BASE_TOKEN, to]
    : [from, to];
  validatePath(path);
  return path;
}

/** Derives the CREATE2 address of a pair. A derived address does not prove that the pair exists. */
export function computePairAddress(tokenA: Address, tokenB: Address): Address {
  const a = getAddress(tokenA), b = getAddress(tokenB);
  if (a === b) throw new Error("A pair needs two different tokens.");
  const [t0, t1] = BigInt(a) < BigInt(b) ? [a, b] : [b, a];
  return getCreate2Address({
    from: contracts.factory,
    salt: keccak256(encodePacked(["address", "address"], [t0, t1])),
    bytecodeHash: PAIR_INIT_CODE_HASH,
  });
}

export async function getPair(client: PublicClient, tokenA: Address, tokenB: Address): Promise<Address | null> {
  const pair = await client.readContract({
    address: contracts.factory, abi: uniswapV2FactoryAbi, functionName: "getPair", args: [tokenA, tokenB],
  });
  return pair === zeroAddress ? null : pair;
}

export async function getAllPairs(client: PublicClient): Promise<Address[]> {
  const length = await client.readContract({
    address: contracts.factory, abi: uniswapV2FactoryAbi, functionName: "allPairsLength",
  });
  const result: Address[] = [];
  for (let i = 0n; i < length; i++) {
    result.push(await client.readContract({
      address: contracts.factory, abi: uniswapV2FactoryAbi, functionName: "allPairs", args: [i],
    }));
  }
  return result;
}

export type PoolState = {
  address: Address;
  token0: Address;
  token1: Address;
  reserve0: bigint;
  reserve1: bigint;
  blockTimestampLast: number;
};

export async function readPool(client: PublicClient, pair: Address): Promise<PoolState> {
  const [token0, token1, reserves] = await Promise.all([
    client.readContract({ address: pair, abi: uniswapV2PairAbi, functionName: "token0" }),
    client.readContract({ address: pair, abi: uniswapV2PairAbi, functionName: "token1" }),
    client.readContract({ address: pair, abi: uniswapV2PairAbi, functionName: "getReserves" }),
  ]);
  return { address: pair, token0, token1, reserve0: reserves[0], reserve1: reserves[1], blockTimestampLast: reserves[2] };
}

/** Calculates one hop from reserves, including the 0.30% swap fee. */
export function calculateAmountOut(amountIn: bigint, reserveIn: bigint, reserveOut: bigint): bigint {
  if (amountIn <= 0n) throw new Error("Input amount must be positive.");
  if (reserveIn <= 0n || reserveOut <= 0n) throw new Error("Pool has no liquidity.");
  const amountInWithFee = amountIn * (10_000n - SWAP_FEE_BPS);
  return (amountInWithFee * reserveOut) / (reserveIn * 10_000n + amountInWithFee);
}

/** Applies a slippage tolerance in basis points (50 = 0.50%), rounding down. */
export function applySlippage(amountOut: bigint, slippageBps: number): bigint {
  if (!Number.isInteger(slippageBps) || slippageBps < 0 || slippageBps >= 10_000) {
    throw new Error("Slippage must be a whole number of basis points from 0 to 9999.");
  }
  if (amountOut < 0n) throw new Error("Output amount cannot be negative.");
  return (amountOut * BigInt(10_000 - slippageBps)) / 10_000n;
}

export type SwapQuote = {
  path: Address[];
  amounts: readonly bigint[];
  amountIn: bigint;
  amountOut: bigint;
};

/** Gets a live router quote. All amounts are in each token's smallest unit. */
export async function getQuote(client: PublicClient, amountIn: bigint, path: readonly Address[]): Promise<SwapQuote> {
  if (amountIn <= 0n) throw new Error("Input amount must be positive.");
  validatePath(path);
  const amounts = await client.readContract({
    address: contracts.router,
    abi: uniswapV2Router02Abi,
    functionName: "getAmountsOut",
    args: [amountIn, [...path]],
  });
  const amountOut = amounts[amounts.length - 1];
  if (amountOut === undefined) throw new Error("Router returned no quote.");
  return { path: [...path], amounts, amountIn, amountOut };
}

async function pairHasLiquidity(client: PublicClient, tokenA: Address, tokenB: Address): Promise<boolean> {
  const pair = await getPair(client, tokenA, tokenB);
  if (!pair) return false;
  const [reserve0, reserve1] = await client.readContract({
    address: pair, abi: uniswapV2PairAbi, functionName: "getReserves",
  });
  return reserve0 > 0n && reserve1 > 0n;
}

/** Chooses a direct pair with liquidity when one exists; otherwise routes through QOMX. */
export async function findSwapPath(client: PublicClient, tokenIn: Address, tokenOut: Address): Promise<Address[]> {
  const direct = buildSwapPath(tokenIn, tokenOut);
  if (await pairHasLiquidity(client, tokenIn, tokenOut)) return direct;
  const routed = buildSwapPath(tokenIn, tokenOut, true);
  for (let i = 0; i < routed.length - 1; i++) {
    if (!(await pairHasLiquidity(client, routed[i]!, routed[i + 1]!))) throw new Error("No QomSwap route found.");
  }
  return routed;
}

export type UnsignedTransaction = { to: Address; data: Hex; value: bigint };

export type SwapOptions = {
  quote: SwapQuote;
  recipient: Address;
  slippageBps: number;
  /** Unix timestamp in seconds. Required so callers choose an explicit expiry. */
  deadline: bigint;
  /** Calculate the expected output separately for tokens that deduct a fee on transfer. */
  supportsFeeOnTransfer?: boolean;
  minimumReceived?: bigint;
};

/**
 * Encodes a token-to-token swap without signing or sending it.
 * The router must first receive an ERC-20 approval for the input token, including QOMX.
 * Always send value 0; QOMX is transferred through its ERC-20 interface.
 */
export function buildSwapTransaction(options: SwapOptions): UnsignedTransaction {
  const { quote, recipient, slippageBps, deadline } = options;
  validatePath(quote.path);
  if (quote.amountIn <= 0n || quote.amountOut <= 0n) throw new Error("Swap amounts must be positive.");
  if (getAddress(recipient) === zeroAddress) throw new Error("Recipient cannot be the zero address.");
  if (deadline <= BigInt(Math.floor(Date.now() / 1000))) throw new Error("Deadline must be in the future.");
  const slippageMinimum = applySlippage(quote.amountOut, slippageBps);
  const minimum = options.minimumReceived ?? slippageMinimum;
  if (options.supportsFeeOnTransfer && options.minimumReceived === undefined) {
    throw new Error("For tokens with a transfer fee, provide minimumReceived after the transfer fee.");
  }
  if (minimum <= 0n) throw new Error("Minimum received must be positive.");
  const args = [quote.amountIn, minimum, quote.path, recipient, deadline] as const;
  const data = options.supportsFeeOnTransfer
    ? encodeFunctionData({ abi: uniswapV2Router02Abi, functionName: "swapExactTokensForTokensSupportingFeeOnTransferTokens", args })
    : encodeFunctionData({ abi: uniswapV2Router02Abi, functionName: "swapExactTokensForTokens", args });
  return { to: contracts.router, data, value: 0n };
}

/** Encodes an exact approval for the QomSwap router. */
export function buildApprovalTransaction(token: Address, amount: bigint): UnsignedTransaction {
  if (amount < 0n) throw new Error("Approval amount cannot be negative.");
  return {
    to: getAddress(token),
    data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [contracts.router, amount] }),
    value: 0n,
  };
}

export async function readToken(client: PublicClient, token: Address) {
  const [name, symbol, decimals, totalSupply] = await Promise.all([
    client.readContract({ address: token, abi: erc20Abi, functionName: "name" }),
    client.readContract({ address: token, abi: erc20Abi, functionName: "symbol" }),
    client.readContract({ address: token, abi: erc20Abi, functionName: "decimals" }),
    client.readContract({ address: token, abi: erc20Abi, functionName: "totalSupply" }),
  ]);
  return { address: token, name, symbol, decimals, totalSupply };
}

export async function readBalance(client: PublicClient, token: Address, account: Address): Promise<bigint> {
  return client.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [account] });
}

export async function readStakedQomx(client: PublicClient, account: Address) {
  const address = tokenAddresses.stQomx;
  const [shares, exchangeRate] = await Promise.all([
    client.readContract({ address, abi: stQomxAbi, functionName: "balanceOf", args: [account] }),
    client.readContract({ address, abi: stQomxAbi, functionName: "exchangeRate" }),
  ]);
  const assets = await client.readContract({ address, abi: stQomxAbi, functionName: "convertToAssets", args: [shares] });
  return { shares, assets, exchangeRate };
}

/** Resolves a .qom name or bare label. Returns null when the name is not registered. */
export async function resolveQomName(client: PublicClient, name: string): Promise<Address | null> {
  const label = name.trim().toLowerCase().replace(/\.qom$/, "");
  if (!label) throw new Error("Name cannot be empty.");
  const address = await client.readContract({
    address: contracts.nameRegistry, abi: qomNameRegistryAbi, functionName: "resolve", args: [label],
  });
  return address === zeroAddress ? null : address;
}

export async function reverseResolveQomName(client: PublicClient, account: Address): Promise<string | null> {
  const label = await client.readContract({
    address: contracts.nameRegistry, abi: qomNameRegistryAbi, functionName: "reverseResolve", args: [account],
  });
  return label ? label + ".qom" : null;
}
