export type Category =
  | "sns"
  | "shopping"
  | "ai"
  | "banking"
  | "work"
  | "etc";

export interface Credential {
  id: string;
  title: string;
  category: Category;
  username: string;
  password: string;
  url?: string;
  memo?: string;
  favorite?: boolean;
  createdAt: number;
  updatedAt: number;
}

/** 복호화된 금고의 평문 형태 (메모리에만 존재) */
export interface VaultData {
  version: number;
  credentials: Credential[];
}

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "sns", label: "SNS" },
  { id: "shopping", label: "쇼핑" },
  { id: "ai", label: "AI" },
  { id: "banking", label: "은행/금융" },
  { id: "work", label: "업무" },
  { id: "etc", label: "기타" },
];
