import type { Address, Hex } from "viem";

export const contracts = {
  "factory": "0x35e759b084d97919138Ac8CbC8182fE68dcf69c3",
  "router": "0x6d114d36F04941dCf5dD26445AB975bf7A4f1A34",
  "nameRegistry": "0xDD00d301083Dd1C028Dfe2300633a7d3f1C61A8A",
  "sessionKeys": "0x837e3a403bed036a7D1Aef415cC2a1452426ab14",
  "lockbox": "0x0ac10C61C5Dae53FdFcC627A5Cc60b268C142aE6",
  "sentinelMultisigFactory": "0xE4acF2d5d114823478fC65D4E63eE512B2646057",
  "sentinelMultisigImplementation": "0x2a97a0eB230761235C5F861F329ED0e722b3970E",
  "inheritanceFactory": "0x008e27E4eE5B8f661d37170A7C3C54899Cd2B1A0",
  "inheritanceVaultImplementation": "0xF445204F050Dc06B44C92a9A17DaE7272ce0Ec87",
  "attestations": "0x132bD376bcccF4448411E48BB9c538F144FA0222",
  "botWalletFactory": "0xD3dfe82eBE01430972127e96AaaE4853DC41C4B4",
  "botWalletImplementation": "0xAbADcf99FdF2cFc73bf818681F4Cd085E3aB0d83",
  "limitOrders": "0x0BA02E0E13E45129375cfFF58df822146A25f11b",
  "autoBuy": "0x040f8b5DF9d05cFf15fE9507975aC8fB873B9516",
  "bondingCurve": "0x082c612D31f775D5aD5A66d24Bc7496a6c688861",
  "quantumEscrow": "0x9015AE3f70172d524e0946878C374E1b9BdE385E",
  "otcSwap": "0x8b2Fa74D1dfffE0a332a13FEfd74534eAA6e2181"
} as const satisfies Record<string, Address>;

export const precompiles = {
  "mlDsa87Verify": "0x0000000000000000000000000000000000000401",
  "quantumVault": "0x0000000000000000000000000000000000000402"
} as const satisfies Record<string, Address>;

export const tokenAddresses = {
  "qomx": "0xD4949664cD82660AaE99bEdc034a0deA8A0bd517",
  "stQomx": "0xB81D73C9F3B25c2807De43CB7B74f087bF1FDce3",
  "q": "0xd53D9f937537262F78AEC261785D731E9E829138",
  "qswap": "0x167B8EEa92BCC02ccb386647A02F59AfeE8066AC",
  "qbit": "0x239743d34aB142c7873432E012c4845A97B93ff9",
  "shibaPredator": "0x8A58c9d2190ca55328FdDa2658c410E877FC9724",
  "caw": "0x54b93C6988cb32a824d4fa9514dD5B07a7Ab8f07",
  "strat": "0x50ff8f468a55E06a2FFe0B8d8e560d60605506b9"
} as const satisfies Record<string, Address>;

export const pairs = {
  "qomxQ": "0x53578385cAb6BA7563F8BB493C1D4bfB63b5bc7B",
  "qswapQomx": "0x675Da1Ee22E309F0541f89fDC975618B9149BaAC",
  "stQomxQomx": "0x0ab58DF7533bE9f132525043c061a9022aC2c683",
  "qbitQomx": "0x46E717Ab6bcc64f5cA2f78cFA6cbef249E2F8B9F",
  "cawQomx": "0x8ad72acedA0033aa333DCaCB30Def2aeCFa98DF2",
  "stratQomx": "0x54Cb1d3b9Bb885Dc0E10d3ca2969DCae48747251",
  "shibaPredatorQomx": "0xf68B69CC0dc228114e5D58c031ccEE886059B86e"
} as const satisfies Record<string, Address>;

export const FACTORY_START_BLOCK = 106407n;
export const PAIR_INIT_CODE_HASH: Hex = "0xea9ec5ad6d7263320113bc72e1b0e0cf22c557352f2961b7fd3d5761bc81149c";
/** Swap fee charged on each hop, in basis points: 30 = 0.30%. */
export const SWAP_FEE_BPS = 30n;

/**
 * Use tokenAddresses.qomx directly in swap paths.
 * The router's WETH() function returns a separate, unused wrapper.
 */
export const BASE_TOKEN = tokenAddresses.qomx;

export const tokens = [
  {
    "chainId": 33303,
    "address": "0xD4949664cD82660AaE99bEdc034a0deA8A0bd517",
    "symbol": "QOMX",
    "name": "QOMX",
    "decimals": 18
  },
  {
    "chainId": 33303,
    "address": "0xB81D73C9F3B25c2807De43CB7B74f087bF1FDce3",
    "symbol": "stQOMX",
    "name": "Staked QOMX",
    "decimals": 18
  },
  {
    "chainId": 33303,
    "address": "0xd53D9f937537262F78AEC261785D731E9E829138",
    "symbol": "Q",
    "name": "Q Stablecoin",
    "decimals": 6
  },
  {
    "chainId": 33303,
    "address": "0x167B8EEa92BCC02ccb386647A02F59AfeE8066AC",
    "symbol": "QSWAP",
    "name": "Qomswap",
    "decimals": 18
  },
  {
    "chainId": 33303,
    "address": "0x239743d34aB142c7873432E012c4845A97B93ff9",
    "symbol": "QBIT",
    "name": "Qubit",
    "decimals": 18
  },
  {
    "chainId": 33303,
    "address": "0x8A58c9d2190ca55328FdDa2658c410E877FC9724",
    "symbol": "QOM",
    "name": "Shiba Predator",
    "decimals": 18
  },
  {
    "chainId": 33303,
    "address": "0x54b93C6988cb32a824d4fa9514dD5B07a7Ab8f07",
    "symbol": "CAW",
    "name": "A Hunters Dream",
    "decimals": 18
  },
  {
    "chainId": 33303,
    "address": "0x50ff8f468a55E06a2FFe0B8d8e560d60605506b9",
    "symbol": "STRAT",
    "name": "Stratton Surge",
    "decimals": 18
  }
] as const;
