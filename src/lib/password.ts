/** 비밀번호 생성기 & 보안 강도/건강 진단 (전부 로컬에서 수행) */

export interface GenOptions {
  length: number;
  upper: boolean;
  lower: boolean;
  digits: boolean;
  symbols: boolean;
}

const SETS = {
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ", // 혼동 문자(I, O) 제외
  lower: "abcdefghijkmnpqrstuvwxyz", // 혼동 문자(l, o) 제외
  digits: "23456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?",
};

export function generatePassword(opts: GenOptions): string {
  let pool = "";
  if (opts.upper) pool += SETS.upper;
  if (opts.lower) pool += SETS.lower;
  if (opts.digits) pool += SETS.digits;
  if (opts.symbols) pool += SETS.symbols;
  if (!pool) pool = SETS.lower;

  const out: string[] = [];
  const rnd = crypto.getRandomValues(new Uint32Array(opts.length));
  for (let i = 0; i < opts.length; i++) {
    out.push(pool[rnd[i] % pool.length]);
  }
  return out.join("");
}

/** 0~4 점수 + 라벨. zxcvbn 미사용, 경량 휴리스틱. */
export function passwordStrength(pw: string): { score: number; label: string } {
  if (!pw) return { score: 0, label: "없음" };
  let variety = 0;
  if (/[a-z]/.test(pw)) variety++;
  if (/[A-Z]/.test(pw)) variety++;
  if (/[0-9]/.test(pw)) variety++;
  if (/[^a-zA-Z0-9]/.test(pw)) variety++;

  // 근사 엔트로피 = 길이 * log2(문자집합 크기)
  const poolSize = [26, 26, 10, 32].filter((_, i) =>
    [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/][i].test(pw)
  ).reduce((a, b) => a + b, 0);
  const entropy = pw.length * Math.log2(Math.max(poolSize, 2));

  let score: number;
  if (entropy < 28) score = 0;
  else if (entropy < 40) score = 1;
  else if (entropy < 60) score = 2;
  else if (entropy < 80) score = 3;
  else score = 4;

  if (pw.length < 8 && score > 1) score = 1;
  if (variety <= 1 && score > 1) score = 1;

  const labels = ["매우 취약", "취약", "보통", "강함", "매우 강함"];
  return { score, label: labels[score] };
}

import { Credential } from "../types";

export interface SecurityAudit {
  total: number;
  weak: Credential[];
  reused: Credential[];
  old: Credential[];
  score: number; // 0~100
}

const NINETY_DAYS = 1000 * 60 * 60 * 24 * 90;

/** 금고 전체 보안 건강검진 — 데이터는 절대 외부로 나가지 않음 */
export function auditVault(creds: Credential[]): SecurityAudit {
  const weak = creds.filter((c) => passwordStrength(c.password).score <= 1);

  const counts = new Map<string, number>();
  for (const c of creds) {
    if (!c.password) continue;
    counts.set(c.password, (counts.get(c.password) ?? 0) + 1);
  }
  const reused = creds.filter(
    (c) => c.password && (counts.get(c.password) ?? 0) > 1
  );

  const now = Date.now();
  const old = creds.filter((c) => now - c.updatedAt > NINETY_DAYS);

  const total = creds.length;
  let score = 100;
  if (total > 0) {
    const penalty =
      (weak.length / total) * 50 +
      (new Set(reused.map((c) => c.password)).size > 0
        ? (reused.length / total) * 35
        : 0) +
      (old.length / total) * 15;
    score = Math.max(0, Math.round(100 - penalty));
  }

  return { total, weak, reused, old, score };
}
