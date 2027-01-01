import {
  bytesToHex,
  concat,
  encodeAbiParameters,
  encodeFunctionData,
  encodePacked,
  getAddress,
  hexToBytes,
  isAddress,
  isHex,
  keccak256,
  zeroAddress,
  type Address,
  type Hex,
  type PublicClient,
} from "viem";
import { botWalletAbi, botWalletFactoryAbi, quantumAttestationsAbi, quantumVaultAbi, sessionKeysAbi } from "./abis.js";
import { contracts, precompiles, tokenAddresses } from "./addresses.js";
import { QOM_CHAIN_ID } from "./chain.js";

export function configuredContractAddress(raw: string | undefined | null): Address | null {
  const text = raw?.trim();
  if (!text || !/^0x[0-9a-fA-F]{40}$/.test(text) || !isAddress(text)) return null;
  const address = getAddress(text);
  if (address === zeroAddress || BigInt(address) <= 0xfffn) return null;
  if (address.toLowerCase() === "0x000000000000000000000000000000000000dead") return null;
  if (address.toLowerCase() === tokenAddresses.qomx.toLowerCase()) return null;
  return address;
}

export function requireConfiguredContractAddress(raw: string | undefined | null, label: string): Address {
  const address = configuredContractAddress(raw);
  if (!address) throw new Error(label + " needs a deployed contract address.");
  return address;
}

/**
 * Encodes raw input for the ML-DSA-87 verifier at 0x0401.
 * This precompile has no JSON ABI. Input is message || public key (2,592 bytes) || signature (4,627 bytes).
 */
export function encodeMlDsa87VerifyInput(message: Hex, publicKey: Hex, signature: Hex): Hex {
  for (const value of [message, publicKey, signature]) {
    if (!/^0x(?:[0-9a-fA-F]{2})*$/.test(value) || !isHex(value)) throw new Error("Expected byte-aligned hexadecimal data.");
  }
  if ((publicKey.length - 2) / 2 !== ML_DSA_87_PUBKEY_BYTES) throw new Error("ML-DSA-87 public key must be 2,592 bytes.");
  if ((signature.length - 2) / 2 !== ML_DSA_87_SIGNATURE_BYTES) throw new Error("ML-DSA-87 signature must be 4,627 bytes.");
  return concat([message, publicKey, signature]);
}

/** Returns true only when 0x0401 returns one 32-byte word equal to 1. RPC errors are propagated. */
export async function verifyMlDsa87(client: PublicClient, message: Hex, publicKey: Hex, signature: Hex): Promise<boolean> {
  const data = encodeMlDsa87VerifyInput(message, publicKey, signature);
  const result = await client.call({ to: precompiles.mlDsa87Verify, data });
  return result.data === "0x0000000000000000000000000000000000000000000000000000000000000001";
}

/** Encodes a request to close a session. The caller decides whether to sign and send it. */
export function buildCloseSessionTransaction(sessionId: bigint): { to: Address; data: Hex; value: bigint } {
  if (sessionId < 0n) throw new Error("Session id cannot be negative.");
  return {
    to: contracts.sessionKeys,
    data: encodeFunctionData({ abi: sessionKeysAbi, functionName: "close", args: [sessionId] }),
    value: 0n,
  };
}
/** Prefix QuantumAttestations writes in front of every ML-DSA-87 payload. */
export const ATTESTATION_MESSAGE_PREFIX = "qomx-attest-v1:";

export const ATTEST_ACTION = 0x01;
export const REVOKE_ACTION = 0x02;
export const ROTATE_ACTION = 0x03;

export const ML_DSA_87_PUBKEY_BYTES = 2592;
export const ML_DSA_87_SIGNATURE_BYTES = 4627;

export type AttestMessageInput = {
  chainId?: number | bigint;
  contractAddress: Address;
  signerKeyHash: Hex;
  statementHash: Hex;
  expiryBlock: bigint;
  nonce: bigint;
  binding: number;
  boundAccount: Address;
  submitByBlock: bigint;
  supersedes: Hex;
};

export type RevokeMessageInput = {
  chainId?: number | bigint;
  contractAddress: Address;
  id: Hex;
  revokeByBlock: bigint;
};

export type RotateMessageInput = {
  chainId?: number | bigint;
  contractAddress: Address;
  oldKeyHash: Hex;
  newKeyHash: Hex;
  rotationNonce: bigint;
  rotateByBlock: bigint;
};

function requireContractAddress(contractAddress: Address): void {
  if (!configuredContractAddress(contractAddress)) {
    throw new Error("Attestation messages need a deployed contract address.");
  }
}

function chainIdOf(chainId: number | bigint | undefined): bigint {
  if (chainId === undefined) return BigInt(QOM_CHAIN_ID);
  if (typeof chainId === "bigint") {
    if (chainId !== BigInt(QOM_CHAIN_ID)) {
      throw new Error("Attestation messages are only valid on QOM Chain.");
    }
    return chainId;
  }
  if (!Number.isSafeInteger(chainId) || chainId !== QOM_CHAIN_ID) {
    throw new Error("Attestation messages are only valid on QOM Chain.");
  }
  return BigInt(chainId);
}

/**
 * Attest payload:
 * abi.encodePacked(prefix, uint8(0x01), chainId, contract, signerKeyHash, statementHash,
 *   expiryBlock, nonce, binding, boundAccount, submitByBlock, supersedes)
 */
export function buildAttestMessage(input: AttestMessageInput): Hex {
  requireContractAddress(input.contractAddress);
  if (input.binding !== 0 && input.binding !== 1) {
    throw new Error("Attestation binding must be 0 or 1.");
  }
  if (input.binding === 0 && input.boundAccount.toLowerCase() !== zeroAddress) {
    throw new Error("An unbound attestation must use the zero bound account.");
  }
  if (input.binding === 1 && !configuredContractAddress(input.boundAccount)) {
    throw new Error("A bound attestation needs a deployed bound account.");
  }
  return encodePacked(
    [
      "string",
      "uint8",
      "uint256",
      "address",
      "bytes32",
      "bytes32",
      "uint64",
      "uint64",
      "uint8",
      "address",
      "uint64",
      "bytes32",
    ],
    [
      ATTESTATION_MESSAGE_PREFIX,
      ATTEST_ACTION,
      chainIdOf(input.chainId),
      input.contractAddress,
      input.signerKeyHash,
      input.statementHash,
      input.expiryBlock,
      input.nonce,
      input.binding,
      input.boundAccount,
      input.submitByBlock,
      input.supersedes,
    ],
  );
}

/**
 * Revoke payload:
 * abi.encodePacked(prefix, uint8(0x02), chainId, contract, id, revokeByBlock)
 */
export function buildRevokeMessage(input: RevokeMessageInput): Hex {
  requireContractAddress(input.contractAddress);
  return encodePacked(
    ["string", "uint8", "uint256", "address", "bytes32", "uint64"],
    [
      ATTESTATION_MESSAGE_PREFIX,
      REVOKE_ACTION,
      chainIdOf(input.chainId),
      input.contractAddress,
      input.id,
      input.revokeByBlock,
    ],
  );
}

/**
 * Rotate payload:
 * abi.encodePacked(prefix, uint8(0x03), chainId, contract, oldKeyHash, newKeyHash, rotationNonce, rotateByBlock)
 */
export function buildRotateMessage(input: RotateMessageInput): Hex {
  requireContractAddress(input.contractAddress);
  return encodePacked(
    ["string", "uint8", "uint256", "address", "bytes32", "bytes32", "uint64", "uint64"],
    [
      ATTESTATION_MESSAGE_PREFIX,
      ROTATE_ACTION,
      chainIdOf(input.chainId),
      input.contractAddress,
      input.oldKeyHash,
      input.newKeyHash,
      input.rotationNonce,
      input.rotateByBlock,
    ],
  );
}

/** Record id = keccak256(abi.encode(signerKeyHash, uint256(nonce))). */
export function attestationRecordId(signerKeyHash: Hex, nonce: bigint): Hex {
  if (nonce < 0n || nonce > (1n << 64n) - 1n) {
    throw new Error("Attestation nonce must fit in uint64.");
  }
  return keccak256(encodeAbiParameters([{ type: "bytes32" }, { type: "uint256" }], [signerKeyHash, nonce]));
}

/**
 * Bot wallet owner actions are authorized by the owner account.
 * The wallet contract has no ML-DSA-87 signing payload.
 */
export function botWalletHasMlDsaPayload(): false {
  return false;
}

/**
 * SessionManagerV3 session keys are secp256k1 addresses.
 * The live contract has no ML-DSA-87 signing payload.
 */
export function sessionManagerHasMlDsaPayload(): false {
  return false;
}

export const BOT_WALLET_PAGE_CAP = 50n;
export const SESSION_READ_CAP = 20;
export type QuantumPubkey = {
  pubkey: Hex;
  active: boolean;
};

export type SessionStatus = {
  id: bigint;
  owner: Address;
  key: Address;
  account: Address;
  isOpen: boolean;
  sessionOpen: boolean;
  expiresAt: bigint;
  remainingTxs: number;
  remainingValue: bigint;
};

export type SessionStatusResult = {
  sessions: SessionStatus[];
  total: number;
  truncated: boolean;
  status: "ok" | "not_found" | "owner_mismatch";
};

export type BotWalletPage = {
  wallets: Address[];
  total: bigint;
  offset: bigint;
  limit: bigint;
  hasMore: boolean;
};

export type BotWalletState = {
  owner: Address;
  botKey: Address;
  withdrawalAddress: Address;
  maxQomx: bigint;
  maxQomxPerTx: bigint;
  maxQ: bigint;
  maxQPerTx: bigint;
  qomxDeposited: bigint;
  qDeposited: bigint;
  expiry: bigint;
  maxSwaps: number;
  swapsUsed: number;
  maxSlippageBps: number;
  open: boolean;
  state: number;
};

export type AttestationRecord = {
  statementHash: Hex;
  signerKeyHash: Hex;
  issuedBlock: bigint;
  expiryBlock: bigint;
  revoked: boolean;
  binding: number;
  boundAccount: Address;
  supersededBy: Hex;
};

export type AttestationStatusLabel = "not_found" | "valid" | "superseded" | "expired" | "revoked";

export type AttestationStatus = {
  isValid: boolean;
  status: number;
  label: AttestationStatusLabel;
  currentBindingValid: boolean;
};

/** Calldata for 0x0402 pubkey(address). Selector is 0xbe378a62. */
export function encodeQuantumPubkeyCall(account: Address): Hex {
  return encodeFunctionData({
    abi: quantumVaultAbi,
    functionName: "pubkey",
    args: [account],
  });
}

function pubkeyIsActive(pubkey: Hex): boolean {
  const body = pubkey.startsWith("0x") ? pubkey.slice(2) : pubkey;
  if (body.length !== ML_DSA_87_PUBKEY_BYTES * 2) return false;
  return !/^0+$/.test(body);
}

const VAULT_EMPTY_RETURN_BYTES = 64;
const VAULT_RETURN_BYTES = 2656;
const VAULT_ABI_OFFSET = 32n;

/**
 * Decode a canonical 0x0402 `pubkey(address)` return.
 * Unregistered accounts return 64 bytes with offset 0x20 and length 0, or an empty `0x` payload.
 * Registered accounts return 2,656 bytes with offset 0x20 and length 2,592.
 */
export function decodeQuantumVaultReturn(data: Hex | undefined): Hex {
  if (!data || data === "0x") {
    return "0x";
  }
  if (!/^0x(?:[0-9a-fA-F]{2})*$/.test(data)) {
    throw new Error("Quantum Vault returned a malformed public key.");
  }
  const bytes = hexToBytes(data);
  if (bytes.length !== VAULT_EMPTY_RETURN_BYTES && bytes.length !== VAULT_RETURN_BYTES) {
    throw new Error("Quantum Vault returned a malformed public key.");
  }
  const offset = BigInt(bytesToHex(bytes.subarray(0, 32)));
  const length = BigInt(bytesToHex(bytes.subarray(32, 64)));
  if (offset !== VAULT_ABI_OFFSET) {
    throw new Error("Quantum Vault returned a malformed public key.");
  }
  if (bytes.length === VAULT_EMPTY_RETURN_BYTES) {
    if (length !== 0n) {
      throw new Error("Quantum Vault returned a malformed public key.");
    }
    return "0x";
  }
  if (length !== BigInt(ML_DSA_87_PUBKEY_BYTES)) {
    throw new Error("Quantum Vault returned a malformed public key.");
  }
  return bytesToHex(bytes.subarray(64, 64 + ML_DSA_87_PUBKEY_BYTES));
}

export async function readQuantumPubkey(client: PublicClient, account: Address): Promise<QuantumPubkey> {
  const result = await client.call({
    to: precompiles.quantumVault,
    data: encodeQuantumPubkeyCall(account),
  });
  const pubkey = decodeQuantumVaultReturn(result.data);
  return { pubkey, active: pubkeyIsActive(pubkey) };
}

async function readOneSession(client: PublicClient, id: bigint): Promise<SessionStatus> {
  const address = contracts.sessionKeys;
  const [owner, key, account, sessionOpen] = await Promise.all([
    client.readContract({ address, abi: sessionKeysAbi, functionName: "sessionOwner", args: [id] }),
    client.readContract({ address, abi: sessionKeysAbi, functionName: "sessionKey", args: [id] }),
    client.readContract({ address, abi: sessionKeysAbi, functionName: "sessionAccount", args: [id] }),
    client.readContract({ address, abi: sessionKeysAbi, functionName: "sessionOpen", args: [id] }),
  ]);
  const [isOpen, expiresAt, remainingTxs, remainingValue] = await Promise.all([
    client.readContract({ address, abi: sessionKeysAbi, functionName: "isOpen", args: [id] }),
    client.readContract({ address, abi: sessionKeysAbi, functionName: "expiresAt", args: [id] }),
    client.readContract({ address, abi: sessionKeysAbi, functionName: "remainingTxs", args: [id] }),
    client.readContract({ address, abi: sessionKeysAbi, functionName: "remainingValue", args: [id] }),
  ]);
  return {
    id,
    owner,
    key,
    account,
    isOpen,
    sessionOpen,
    expiresAt,
    remainingTxs: Number(remainingTxs),
    remainingValue,
  };
}

export async function readSessionStatus(
  client: PublicClient,
  user: Address,
  sessionId?: bigint,
): Promise<SessionStatusResult> {
  if (sessionId !== undefined) {
    if (sessionId < 0n) throw new Error("Session id cannot be negative.");
    const owner = await client.readContract({
      address: contracts.sessionKeys,
      abi: sessionKeysAbi,
      functionName: "sessionOwner",
      args: [sessionId],
    });
    if (owner === zeroAddress) {
      return { sessions: [], total: 0, truncated: false, status: "not_found" };
    }
    if (owner.toLowerCase() !== user.toLowerCase()) {
      return { sessions: [], total: 0, truncated: false, status: "owner_mismatch" };
    }
    const session = await readOneSession(client, sessionId);
    return { sessions: [session], total: 1, truncated: false, status: "ok" };
  }
  const ids = await client.readContract({
    address: contracts.sessionKeys,
    abi: sessionKeysAbi,
    functionName: "sessionsOf",
    args: [user],
  });
  const truncated = ids.length > SESSION_READ_CAP;
  const slice = [...ids.slice(-SESSION_READ_CAP)].reverse();
  const sessions: SessionStatus[] = [];
  for (const id of slice) {
    sessions.push(await readOneSession(client, id));
  }
  return { sessions, total: ids.length, truncated, status: "ok" };
}

async function readBotWalletFields(client: PublicClient, wallet: Address) {
  const first = await Promise.all([
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "owner" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "botKey" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "withdrawalAddress" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "maxQomx" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "maxQomxPerTx" }),
  ]);
  const second = await Promise.all([
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "maxQ" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "maxQPerTx" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "qomxDeposited" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "qDeposited" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "expiry" }),
  ]);
  const third = await Promise.all([
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "maxSwaps" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "swapsUsed" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "maxSlippageBps" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "isOpen" }),
    client.readContract({ address: wallet, abi: botWalletAbi, functionName: "state" }),
  ]);
  return [...first, ...second, ...third] as const;
}

export async function readBotWalletState(client: PublicClient, walletAddress: Address): Promise<BotWalletState> {
  const wallet = requireConfiguredContractAddress(walletAddress, "Bot wallet");
  const [
    owner,
    botKey,
    withdrawalAddress,
    maxQomx,
    maxQomxPerTx,
    maxQ,
    maxQPerTx,
    qomxDeposited,
    qDeposited,
    expiry,
    maxSwaps,
    swapsUsed,
    maxSlippageBps,
    open,
    state,
  ] = await readBotWalletFields(client, wallet);
  return {
    owner,
    botKey,
    withdrawalAddress,
    maxQomx,
    maxQomxPerTx,
    maxQ,
    maxQPerTx,
    qomxDeposited,
    qDeposited,
    expiry,
    maxSwaps: Number(maxSwaps),
    swapsUsed: Number(swapsUsed),
    maxSlippageBps: Number(maxSlippageBps),
    open,
    state: Number(state),
  };
}

/** Clamp a requested page so the caller never asks the factory for an unbounded list. */
export function clampBotWalletPage(count: bigint, offset: bigint, limit: bigint): { offset: bigint; limit: bigint } {
  const safeOffset = offset < 0n ? 0n : offset;
  const requested = limit <= 0n ? 0n : limit > BOT_WALLET_PAGE_CAP ? BOT_WALLET_PAGE_CAP : limit;
  if (safeOffset >= count || requested === 0n) return { offset: safeOffset, limit: 0n };
  const left = count - safeOffset;
  return { offset: safeOffset, limit: requested < left ? requested : left };
}

export async function listOwnerBotWallets(
  client: PublicClient,
  factoryAddress: Address,
  owner: Address,
  offset = 0n,
  limit = BOT_WALLET_PAGE_CAP,
): Promise<BotWalletPage> {
  const factory = requireConfiguredContractAddress(factoryAddress, "Bot wallet factory");
  const total = await client.readContract({
    address: factory,
    abi: botWalletFactoryAbi,
    functionName: "walletCountOf",
    args: [owner],
  });
  const page = clampBotWalletPage(total, offset, limit);
  if (page.limit === 0n) {
    return { wallets: [], total, offset: page.offset, limit: 0n, hasMore: page.offset < total };
  }
  const wallets = [
    ...(await client.readContract({
      address: factory,
      abi: botWalletFactoryAbi,
      functionName: "getOwnerWalletsPage",
      args: [owner, page.offset, page.limit],
    })),
  ];
  return {
    wallets,
    total,
    offset: page.offset,
    limit: page.limit,
    hasMore: page.offset + BigInt(wallets.length) < total,
  };
}

function asRecord(value: unknown): AttestationRecord {
  if (Array.isArray(value)) {
    return {
      statementHash: value[0] as Hex,
      signerKeyHash: value[1] as Hex,
      issuedBlock: BigInt(value[2] as bigint | number),
      expiryBlock: BigInt(value[3] as bigint | number),
      revoked: Boolean(value[4]),
      binding: Number(value[5]),
      boundAccount: value[6] as Address,
      supersededBy: value[7] as Hex,
    };
  }
  const row = value as AttestationRecord;
  return {
    statementHash: row.statementHash,
    signerKeyHash: row.signerKeyHash,
    issuedBlock: BigInt(row.issuedBlock),
    expiryBlock: BigInt(row.expiryBlock),
    revoked: Boolean(row.revoked),
    binding: Number(row.binding),
    boundAccount: row.boundAccount,
    supersededBy: row.supersededBy,
  };
}

/**
 * QuantumAttestations.verify status codes:
 * 0 missing, 1 current or superseded, 2 expired, 3 revoked.
 * A superseded record returns valid=false with status 1.
 */
export function attestationStatusLabel(isValid: boolean, status: number): AttestationStatusLabel {
  if (status === 0) return "not_found";
  if (status === 2) return "expired";
  if (status === 3) return "revoked";
  if (status === 1 && isValid) return "valid";
  if (status === 1) return "superseded";
  return "not_found";
}

export async function readAttestation(
  client: PublicClient,
  contractAddress: Address,
  uid: Hex,
): Promise<AttestationRecord> {
  const address = requireConfiguredContractAddress(contractAddress, "Attestations");
  const raw = await client.readContract({
    address,
    abi: quantumAttestationsAbi,
    functionName: "record",
    args: [uid],
  });
  return asRecord(raw);
}

export async function readAttestationStatus(
  client: PublicClient,
  contractAddress: Address,
  uid: Hex,
): Promise<AttestationStatus> {
  const address = requireConfiguredContractAddress(contractAddress, "Attestations");
  const [isValid, status] = await client.readContract({
    address,
    abi: quantumAttestationsAbi,
    functionName: "verify",
    args: [uid],
  });
  const currentBindingValid = await client.readContract({
    address,
    abi: quantumAttestationsAbi,
    functionName: "verifyCurrentBinding",
    args: [uid],
  });
  const code = Number(status);
  return { isValid, status: code, label: attestationStatusLabel(isValid, code), currentBindingValid };
}

export async function isAttestationValid(
  client: PublicClient,
  contractAddress: Address,
  uid: Hex,
): Promise<boolean> {
  const result = await readAttestationStatus(client, contractAddress, uid);
  return result.isValid;
}
