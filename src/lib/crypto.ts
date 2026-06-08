/**
 * 제로-나레지(Zero-Knowledge) 암호화 코어
 *
 * 모든 암복호화는 사용자의 브라우저(클라이언트)에서만 일어납니다.
 * 마스터 비밀번호와 그로부터 파생된 키는 절대 디스크/서버로 전송되지 않으며,
 * 메모리에만 존재하고 잠금 시 폐기됩니다.
 *
 * - 키 파생: PBKDF2-HMAC-SHA256
 * - 암호화: AES-GCM 256bit (인증된 암호화)
 */

const ENC = new TextEncoder();
const DEC = new TextDecoder();

/** 기본 PBKDF2 반복 횟수 (OWASP 권고 수준) */
export const DEFAULT_ITERATIONS = 310_000;

export interface EncryptedPayload {
  /** 포맷 버전 (마이그레이션 대비) */
  v: number;
  /** PBKDF2 salt (base64) */
  salt: string;
  /** AES-GCM IV (base64) */
  iv: string;
  /** 암호문 (base64) */
  ct: string;
  /** PBKDF2 반복 횟수 */
  iter: number;
}

function toBase64(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

export function randomBytes(length: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(length));
}

/** 마스터 비밀번호 + salt -> AES-GCM CryptoKey 파생 */
export async function deriveKey(
  masterPassword: string,
  salt: Uint8Array,
  iterations: number = DEFAULT_ITERATIONS
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    ENC.encode(masterPassword),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/** 임의의 객체를 마스터 키로 암호화한 EncryptedPayload 반환 */
export async function encryptJSON(
  data: unknown,
  key: CryptoKey,
  salt: Uint8Array,
  iterations: number = DEFAULT_ITERATIONS
): Promise<EncryptedPayload> {
  const iv = randomBytes(12);
  const plaintext = ENC.encode(JSON.stringify(data));
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    plaintext as BufferSource
  );

  return {
    v: 1,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ct: toBase64(ct),
    iter: iterations,
  };
}

/** EncryptedPayload를 복호화하여 원본 객체 반환. 비밀번호가 틀리면 throw */
export async function decryptJSON<T>(
  payload: EncryptedPayload,
  key: CryptoKey
): Promise<T> {
  const iv = fromBase64(payload.iv);
  const ct = fromBase64(payload.ct);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    ct as BufferSource
  );
  return JSON.parse(DEC.decode(plaintext)) as T;
}

export { toBase64, fromBase64 };
