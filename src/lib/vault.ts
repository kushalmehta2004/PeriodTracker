// Vault crypto — all operations run in the browser using Web Crypto.
// The raw key never leaves memory; only the encrypted (wrapped) copies go to Supabase.

const PBKDF2_ROUNDS = 600_000;
const enc = new TextEncoder();

function b64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return btoa(String.fromCharCode(...bytes));
}

function unb64(s: string): ArrayBuffer {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer as ArrayBuffer;
}

/** Derive an AES-256-GCM wrapping key from a passphrase + salt via PBKDF2. */
async function deriveWrappingKey(
  passphrase: string,
  salt: BufferSource
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ROUNDS, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['wrapKey', 'unwrapKey']
  );
}

/** Create a brand-new vault: generate a key, lock it twice, return everything. */
export async function createVault(passphrase: string, recoveryCode: string) {
  // Generate the vault key
  const vaultKey = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true, // exportable so we can wrap it
    ['encrypt', 'decrypt']
  );

  // Lock with passphrase
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passphraseWrappingKey = await deriveWrappingKey(passphrase, salt);
  const passphraseIv = crypto.getRandomValues(new Uint8Array(12));
  const lockedByPassphrase = await crypto.subtle.wrapKey(
    'raw',
    vaultKey,
    passphraseWrappingKey,
    { name: 'AES-GCM', iv: passphraseIv }
  );

  // Lock with recovery code
  const recoverySalt = crypto.getRandomValues(new Uint8Array(16));
  const recoveryWrappingKey = await deriveWrappingKey(recoveryCode, recoverySalt);
  const recoveryIv = crypto.getRandomValues(new Uint8Array(12));
  const lockedByRecovery = await crypto.subtle.wrapKey(
    'raw',
    vaultKey,
    recoveryWrappingKey,
    { name: 'AES-GCM', iv: recoveryIv }
  );

  const rawKey = await crypto.subtle.exportKey('raw', vaultKey);

  return {
    vaultKey,
    rawKey,
    // Fields to store in vault_keys table
    salt: b64(salt),
    rounds: PBKDF2_ROUNDS,
    passphrase_iv: b64(passphraseIv),
    locked_by_passphrase: b64(lockedByPassphrase),
    recovery_salt: b64(recoverySalt),
    recovery_iv: b64(recoveryIv),
    locked_by_recovery: b64(lockedByRecovery),
  };
}

/** Unlock the vault with the passphrase. Returns the CryptoKey and raw bytes. */
export async function unlockWithPassphrase(
  passphrase: string,
  record: {
    salt: string;
    passphrase_iv: string;
    locked_by_passphrase: string;
  }
): Promise<{ vaultKey: CryptoKey; rawKey: ArrayBuffer }> {
  const salt = unb64(record.salt);
  const wrappingKey = await deriveWrappingKey(passphrase, salt);
  const iv = unb64(record.passphrase_iv);
  const wrapped = unb64(record.locked_by_passphrase);

  const vaultKey = await crypto.subtle.unwrapKey(
    'raw',
    wrapped,
    wrappingKey,
    { name: 'AES-GCM', iv },
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const rawKey = await crypto.subtle.exportKey('raw', vaultKey);
  return { vaultKey, rawKey };
}

/** Unlock the vault with the recovery code. Returns the key (must set new passphrase after). */
export async function unlockWithRecovery(
  recoveryCode: string,
  record: {
    recovery_salt: string;
    recovery_iv: string;
    locked_by_recovery: string;
  }
): Promise<{ vaultKey: CryptoKey; rawKey: ArrayBuffer }> {
  const salt = unb64(record.recovery_salt);
  const wrappingKey = await deriveWrappingKey(recoveryCode, salt);
  const iv = unb64(record.recovery_iv);
  const wrapped = unb64(record.locked_by_recovery);

  const vaultKey = await crypto.subtle.unwrapKey(
    'raw',
    wrapped,
    wrappingKey,
    { name: 'AES-GCM', iv },
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const rawKey = await crypto.subtle.exportKey('raw', vaultKey);
  return { vaultKey, rawKey };
}

/** Re-lock an already-unlocked key with a new passphrase (used after recovery unlock). */
export async function relockWithPassphrase(
  vaultKey: CryptoKey,
  newPassphrase: string
): Promise<{
  salt: string;
  rounds: number;
  passphrase_iv: string;
  locked_by_passphrase: string;
}> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const wrappingKey = await deriveWrappingKey(newPassphrase, salt);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const wrapped = await crypto.subtle.wrapKey('raw', vaultKey, wrappingKey, {
    name: 'AES-GCM',
    iv,
  });
  return {
    salt: b64(salt),
    rounds: PBKDF2_ROUNDS,
    passphrase_iv: b64(iv),
    locked_by_passphrase: b64(wrapped),
  };
}

/** Encrypt arbitrary JSON data with the vault key. */
export async function encryptItem(
  data: unknown,
  vaultKey: CryptoKey
): Promise<{ ciphertext: string; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = enc.encode(JSON.stringify(data));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    vaultKey,
    plaintext
  );
  return { ciphertext: b64(ciphertext), iv: b64(iv) };
}

/** Decrypt a vault item and parse it as JSON. */
export async function decryptItem<T>(
  ciphertext: string,
  iv: string,
  vaultKey: CryptoKey
): Promise<T> {
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(iv) },
    vaultKey,
    unb64(ciphertext)
  );
  return JSON.parse(new TextDecoder().decode(plaintext)) as T;
}

/** Derive a deterministic vault item ID: HMAC-SHA-256(type+date, rawKey). */
export async function vaultItemId(
  type: string,
  date: string,
  rawKey: ArrayBuffer
): Promise<string> {
  const hmacKey = await crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    'HMAC',
    hmacKey,
    enc.encode(`${type}:${date}`)
  );
  return b64(sig);
}

/** Generate a random recovery code: XXXX-XXXX-XXXX-XXXX-XXXX-XXXX */
export function generateRecoveryCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous O/0 I/1
  const groups: string[] = [];
  for (let i = 0; i < 6; i++) {
    let group = '';
    for (let j = 0; j < 4; j++) {
      group += chars[crypto.getRandomValues(new Uint8Array(1))[0] % chars.length];
    }
    groups.push(group);
  }
  return groups.join('-');
}
