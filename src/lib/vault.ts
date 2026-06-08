/**
 * 금고(Vault) 영속화 계층
 *
 * 브라우저 localStorage에는 "암호화된 blob"만 저장됩니다.
 * 평문 자격증명과 마스터 키는 메모리(런타임)에만 존재합니다.
 *
 * 클라우드 동기화로 확장할 때도 이 EncryptedPayload를 그대로 올리면
 * 서버는 내용을 전혀 알 수 없는 제로-나레지 구조가 유지됩니다.
 */

import {
  DEFAULT_ITERATIONS,
  EncryptedPayload,
  decryptJSON,
  deriveKey,
  encryptJSON,
  fromBase64,
  randomBytes,
} from "./crypto";
import { VaultData } from "../types";

const STORAGE_KEY = "keyvault.blob.v1";

export function vaultExists(): boolean {
  return localStorage.getItem(STORAGE_KEY) !== null;
}

export function loadPayload(): EncryptedPayload | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as EncryptedPayload;
  } catch {
    return null;
  }
}

function savePayload(payload: EncryptedPayload) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export interface UnlockedVault {
  key: CryptoKey;
  salt: Uint8Array;
  iterations: number;
  data: VaultData;
}

const EMPTY_VAULT: VaultData = { version: 1, credentials: [] };

/** 신규 금고 생성 (최초 마스터 비밀번호 설정) */
export async function createVault(masterPassword: string): Promise<UnlockedVault> {
  const salt = randomBytes(16);
  const iterations = DEFAULT_ITERATIONS;
  const key = await deriveKey(masterPassword, salt, iterations);
  const payload = await encryptJSON(EMPTY_VAULT, key, salt, iterations);
  savePayload(payload);
  return { key, salt, iterations, data: EMPTY_VAULT };
}

/** 기존 금고 잠금 해제. 비밀번호가 틀리면 throw */
export async function unlockVault(masterPassword: string): Promise<UnlockedVault> {
  const payload = loadPayload();
  if (!payload) throw new Error("금고가 존재하지 않습니다.");

  const salt = fromBase64(payload.salt);
  const key = await deriveKey(masterPassword, salt, payload.iter);
  const data = await decryptJSON<VaultData>(payload, key); // 실패 시 throw = 비밀번호 오류
  return { key, salt, iterations: payload.iter, data };
}

/** 현재 메모리 상태를 암호화하여 저장 */
export async function persist(vault: UnlockedVault): Promise<void> {
  const payload = await encryptJSON(
    vault.data,
    vault.key,
    vault.salt,
    vault.iterations
  );
  savePayload(payload);
}

/** 암호화된 백업 파일(JSON) 문자열 생성 — 기기 이동/폰 교체용 */
export function exportBlob(): string | null {
  const payload = loadPayload();
  if (!payload) return null;
  return JSON.stringify(
    { app: "KeyVault", kind: "encrypted-backup", ...payload },
    null,
    2
  );
}

/** 백업 파일 내용을 검증 후 localStorage에 복원 */
export function importBlob(fileContents: string): void {
  const parsed = JSON.parse(fileContents);
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof parsed.salt !== "string" ||
    typeof parsed.iv !== "string" ||
    typeof parsed.ct !== "string"
  ) {
    throw new Error("올바른 KeyVault 백업 파일이 아닙니다.");
  }
  const payload: EncryptedPayload = {
    v: parsed.v ?? 1,
    salt: parsed.salt,
    iv: parsed.iv,
    ct: parsed.ct,
    iter: parsed.iter ?? DEFAULT_ITERATIONS,
  };
  savePayload(payload);
}

/** 금고 완전 삭제 (이 기기에서) */
export function destroyVault(): void {
  localStorage.removeItem(STORAGE_KEY);
}
