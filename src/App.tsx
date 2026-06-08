import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Shield, Lock, Plus, Search, Copy, Eye, EyeOff, Trash2, Edit3,
  Star, RefreshCw, Download, Upload, LogOut, ShieldCheck, X,
  AlertTriangle, KeyRound, Wand2, Check,
} from "lucide-react";
import { CATEGORIES, Category, Credential, VaultData } from "./types";
import {
  UnlockedVault, createVault, exportBlob,
  importBlob, persist, unlockVault, vaultExists,
} from "./lib/vault";
import {
  GenOptions, auditVault, generatePassword, passwordStrength,
} from "./lib/password";

const AUTO_LOCK_MS = 5 * 60 * 1000; // 5분 미사용 시 자동 잠금
const CLIPBOARD_CLEAR_MS = 20 * 1000; // 클립보드 20초 후 자동 비움

const uid = () =>
  (crypto.randomUUID && crypto.randomUUID()) ||
  Math.random().toString(36).slice(2) + Date.now().toString(36);

// ─────────────────────────────────────────── 강도 바
function StrengthBar({ password }: { password: string }) {
  const { score, label } = passwordStrength(password);
  const colors = ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-emerald-500", "bg-emerald-400"];
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 flex gap-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= score && password ? colors[score] : "bg-white/10"}`} />
        ))}
      </div>
      <span className="text-[11px] font-bold text-emerald-300/70 w-16 text-right">{password ? label : ""}</span>
    </div>
  );
}

// ─────────────────────────────────────────── 잠금/설정 화면
function LockScreen({ onUnlocked }: { onUnlocked: (v: UnlockedVault) => void }) {
  const exists = vaultExists();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!pw) return;
    if (!exists && pw !== confirm) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }
    if (!exists && passwordStrength(pw).score < 2) {
      setError("마스터 비밀번호는 더 강력해야 합니다 (12자 이상, 혼합 권장).");
      return;
    }
    setBusy(true);
    try {
      const vault = exists ? await unlockVault(pw) : await createVault(pw);
      onUnlocked(vault);
    } catch {
      setError("마스터 비밀번호가 올바르지 않습니다.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#022c22]">
      <div className="glass-morphism w-full max-w-md p-10 border border-white/10 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="bg-primary-600 p-4 rounded-3xl shadow-2xl shadow-primary-900/50 mb-5 rotate-2">
            <Shield size={40} className="text-white fill-white/10" />
          </div>
          <h1 className="text-3xl font-black tracking-tighter gradient-text">KeyVault</h1>
          <p className="text-[11px] font-bold text-emerald-500/50 tracking-[0.3em] uppercase mt-1">
            Zero-Knowledge Password Manager
          </p>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="text-xs font-bold text-emerald-300/60 uppercase tracking-wider">마스터 비밀번호</label>
            <input
              type="password" autoFocus value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder={exists ? "비밀번호 입력" : "강력한 마스터 비밀번호 생성"}
              className="mt-2 w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary-500 transition-colors"
            />
            {!exists && <div className="mt-2"><StrengthBar password={pw} /></div>}
          </div>

          {!exists && (
            <div>
              <label className="text-xs font-bold text-emerald-300/60 uppercase tracking-wider">비밀번호 확인</label>
              <input
                type="password" value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="다시 입력"
                className="mt-2 w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary-500 transition-colors"
              />
            </div>
          )}

          {error && (
            <p className="text-sm text-red-400 flex items-center gap-2">
              <AlertTriangle size={16} /> {error}
            </p>
          )}

          {!exists && (
            <div className="text-[11px] leading-relaxed text-emerald-300/40 bg-black/30 rounded-xl p-4 border border-white/5">
              ⚠️ 마스터 비밀번호는 <b className="text-emerald-300/70">복구가 불가능</b>합니다.
              제로-나레지 설계상 서버도 내용을 알 수 없습니다. 안전한 곳에 보관하세요.
            </div>
          )}

          <button
            type="submit" disabled={busy}
            className="w-full bg-primary-600 hover:bg-primary-500 disabled:bg-white/10 text-white py-3.5 rounded-xl font-black transition-all shadow-xl shadow-primary-900/40 flex items-center justify-center gap-2"
          >
            <Lock size={18} />
            {busy ? "처리 중..." : exists ? "잠금 해제" : "금고 생성"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────── 비밀번호 생성기 (모달 내)
function GeneratorField({ onChange }: { onChange: (v: string) => void }) {
  const [opts, setOpts] = useState<GenOptions>({
    length: 16, upper: true, lower: true, digits: true, symbols: true,
  });
  const roll = () => onChange(generatePassword(opts));
  return (
    <div className="mt-3 bg-black/30 rounded-xl p-4 border border-white/5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-emerald-300/60 flex items-center gap-2"><Wand2 size={14} /> 비밀번호 생성기</span>
        <button type="button" onClick={roll} className="text-primary-400 hover:text-primary-300 flex items-center gap-1 text-xs font-bold">
          <RefreshCw size={13} /> 생성
        </button>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-[11px] text-emerald-300/50 w-12">길이 {opts.length}</span>
        <input
          type="range" min={8} max={40} value={opts.length}
          onChange={(e) => setOpts({ ...opts, length: Number(e.target.value) })}
          className="flex-1 accent-primary-500"
        />
      </div>
      <div className="flex flex-wrap gap-3 text-[11px]">
        {([["upper", "ABC"], ["lower", "abc"], ["digits", "123"], ["symbols", "#$%"]] as const).map(([k, lbl]) => (
          <label key={k} className="flex items-center gap-1.5 text-emerald-300/60 cursor-pointer">
            <input type="checkbox" checked={opts[k]} onChange={(e) => setOpts({ ...opts, [k]: e.target.checked })} className="accent-primary-500" />
            {lbl}
          </label>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────── 자격증명 추가/편집 모달
function CredentialModal({
  initial, onSave, onClose,
}: {
  initial: Credential | null;
  onSave: (c: Credential) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<Credential>(
    initial ?? {
      id: uid(), title: "", category: "etc", username: "", password: "",
      url: "", memo: "", favorite: false, createdAt: Date.now(), updatedAt: Date.now(),
    }
  );
  const [showPw, setShowPw] = useState(false);
  const set = (k: keyof Credential, v: unknown) => setForm({ ...form, [k]: v });

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    onSave({ ...form, updatedAt: Date.now() });
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4">
      <form onSubmit={save} className="glass-morphism w-full max-w-lg border border-white/10 max-h-[92vh] overflow-y-auto custom-scrollbar">
        <div className="p-6 border-b border-white/5 flex justify-between items-center sticky top-0 bg-[#022c22]/80 backdrop-blur-xl z-10">
          <h2 className="text-xl font-black text-white">{initial ? "자격증명 편집" : "새 자격증명"}</h2>
          <button type="button" onClick={onClose} className="p-2 hover:bg-white/10 rounded-full"><X size={20} className="text-emerald-400" /></button>
        </div>

        <div className="p-6 space-y-4">
          <Field label="서비스명 *">
            <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="예: 네이버, 토스, ChatGPT" className={inputCls} autoFocus />
          </Field>

          <Field label="분류">
            <select value={form.category} onChange={(e) => set("category", e.target.value as Category)} className={inputCls}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id} className="bg-[#022c22]">{c.label}</option>)}
            </select>
          </Field>

          <Field label="아이디 / 이메일">
            <input value={form.username} onChange={(e) => set("username", e.target.value)} placeholder="user@example.com" className={inputCls} />
          </Field>

          <Field label="비밀번호">
            <div className="relative">
              <input
                type={showPw ? "text" : "password"} value={form.password}
                onChange={(e) => set("password", e.target.value)}
                className={inputCls + " pr-12 font-mono"}
              />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-400/60 hover:text-emerald-300">
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div className="mt-2"><StrengthBar password={form.password} /></div>
            <GeneratorField onChange={(v) => set("password", v)} />
          </Field>

          <Field label="URL">
            <input value={form.url} onChange={(e) => set("url", e.target.value)} placeholder="https://..." className={inputCls} />
          </Field>

          <Field label="메모">
            <textarea value={form.memo} onChange={(e) => set("memo", e.target.value)} rows={2} className={inputCls + " resize-none"} />
          </Field>
        </div>

        <div className="p-6 border-t border-white/5 flex justify-end gap-3 sticky bottom-0 bg-[#022c22]/80 backdrop-blur-xl">
          <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-xl font-bold text-emerald-400 hover:text-white">취소</button>
          <button type="submit" className="bg-primary-600 hover:bg-primary-500 text-white px-8 py-2.5 rounded-xl font-black shadow-lg shadow-primary-900/40">저장</button>
        </div>
      </form>
    </div>
  );
}

const inputCls = "w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-white outline-none focus:border-primary-500 transition-colors";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-bold text-emerald-300/60 uppercase tracking-wider">{label}</label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

// ─────────────────────────────────────────── 자격증명 카드
function CredentialCard({
  cred, onCopy, onEdit, onDelete, onToggleFav,
}: {
  cred: Credential;
  onCopy: (text: string, what: string) => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleFav: () => void;
}) {
  const [reveal, setReveal] = useState(false);
  const catLabel = CATEGORIES.find((c) => c.id === cred.category)?.label ?? "기타";
  return (
    <div className="glass-morphism p-5 border border-white/5 hover:border-primary-500/30 transition-all group">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-primary-600/20 text-primary-300 flex items-center justify-center font-black text-lg shrink-0">
            {cred.title.charAt(0).toUpperCase() || "?"}
          </div>
          <div className="min-w-0">
            <h3 className="font-black text-white truncate flex items-center gap-2">
              {cred.title}
              <span className="text-[9px] font-bold text-emerald-300/50 bg-emerald-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0">{catLabel}</span>
            </h3>
            <p className="text-xs text-emerald-300/50 truncate">{cred.username || "—"}</p>
          </div>
        </div>
        <button onClick={onToggleFav} className="shrink-0 text-emerald-400/40 hover:text-yellow-400">
          <Star size={16} className={cred.favorite ? "fill-yellow-400 text-yellow-400" : ""} />
        </button>
      </div>

      <div className="mt-4 flex items-center gap-2 bg-black/30 rounded-lg px-3 py-2">
        <span className="font-mono text-sm text-emerald-200/80 flex-1 truncate">
          {reveal ? cred.password || "—" : "••••••••••••"}
        </span>
        <button onClick={() => setReveal(!reveal)} className="text-emerald-400/60 hover:text-emerald-300 p-1">
          {reveal ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
        <button onClick={() => onCopy(cred.password, "비밀번호")} className="text-emerald-400/60 hover:text-emerald-300 p-1">
          <Copy size={15} />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between opacity-60 group-hover:opacity-100 transition-opacity">
        <div className="flex gap-1">
          {cred.username && (
            <button onClick={() => onCopy(cred.username, "아이디")} className="text-[11px] font-bold text-emerald-400/70 hover:text-emerald-300 px-2 py-1 rounded hover:bg-white/5">아이디 복사</button>
          )}
          {cred.url && (
            <a href={cred.url} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-emerald-400/70 hover:text-emerald-300 px-2 py-1 rounded hover:bg-white/5">열기</a>
          )}
        </div>
        <div className="flex gap-1">
          <button onClick={onEdit} className="p-1.5 text-emerald-400/60 hover:text-emerald-300 hover:bg-white/5 rounded"><Edit3 size={15} /></button>
          <button onClick={onDelete} className="p-1.5 text-red-400/60 hover:text-red-400 hover:bg-red-500/10 rounded"><Trash2 size={15} /></button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────── 보안 건강검진 패널
function AuditPanel({ vault }: { vault: VaultData }) {
  const audit = useMemo(() => auditVault(vault.credentials), [vault.credentials]);
  const color = audit.score >= 80 ? "text-emerald-400" : audit.score >= 50 ? "text-yellow-400" : "text-red-400";
  return (
    <div className="glass-morphism p-6 border border-white/5">
      <div className="flex items-center gap-2 mb-5">
        <ShieldCheck size={18} className="text-primary-400" />
        <h3 className="font-black text-white">보안 건강검진</h3>
        <span className="text-[10px] text-emerald-300/40 ml-auto">100% 로컬 분석 · 외부 전송 없음</span>
      </div>
      <div className="flex items-center gap-6">
        <div className="text-center">
          <div className={`text-5xl font-black ${color}`}>{audit.score}</div>
          <div className="text-[10px] font-bold text-emerald-300/40 uppercase tracking-widest mt-1">SCORE</div>
        </div>
        <div className="flex-1 grid grid-cols-3 gap-3 text-center">
          <Metric n={audit.weak.length} label="취약" tone="red" />
          <Metric n={audit.reused.length} label="재사용" tone="orange" />
          <Metric n={audit.old.length} label="오래됨" tone="yellow" />
        </div>
      </div>
    </div>
  );
}
function Metric({ n, label, tone }: { n: number; label: string; tone: string }) {
  const c = n === 0 ? "text-emerald-400" : tone === "red" ? "text-red-400" : tone === "orange" ? "text-orange-400" : "text-yellow-400";
  return (
    <div className="bg-black/30 rounded-xl py-3 border border-white/5">
      <div className={`text-2xl font-black ${c}`}>{n}</div>
      <div className="text-[10px] font-bold text-emerald-300/40 uppercase tracking-wider mt-0.5">{label}</div>
    </div>
  );
}

// ─────────────────────────────────────────── 토스트
function Toast({ msg }: { msg: string }) {
  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] bg-primary-600 text-white px-5 py-3 rounded-xl font-bold shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-4">
      <Check size={16} /> {msg}
    </div>
  );
}

// ─────────────────────────────────────────── 메인 앱
export default function App() {
  const [vault, setVault] = useState<UnlockedVault | null>(null);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Category | "all" | "fav">("all");
  const [modal, setModal] = useState<{ open: boolean; edit: Credential | null }>({ open: false, edit: null });
  const [toast, setToast] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const clipTimer = useRef<number | undefined>(undefined);
  const lockTimer = useRef<number | undefined>(undefined);

  const showToast = useCallback((m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(""), 2000);
  }, []);

  const lock = useCallback(() => {
    setVault(null);
    setQuery("");
    setCat("all");
  }, []);

  // 자동 잠금 타이머 (활동 시 리셋)
  useEffect(() => {
    if (!vault) return;
    const reset = () => {
      window.clearTimeout(lockTimer.current);
      lockTimer.current = window.setTimeout(lock, AUTO_LOCK_MS);
    };
    reset();
    const evts = ["mousemove", "keydown", "click", "scroll"];
    evts.forEach((e) => window.addEventListener(e, reset));
    return () => {
      window.clearTimeout(lockTimer.current);
      evts.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [vault, lock]);

  const save = useCallback(async (next: UnlockedVault) => {
    setVault(next);
    await persist(next);
  }, []);

  const upsert = useCallback(async (c: Credential) => {
    if (!vault) return;
    const exists = vault.data.credentials.some((x) => x.id === c.id);
    const credentials = exists
      ? vault.data.credentials.map((x) => (x.id === c.id ? c : x))
      : [c, ...vault.data.credentials];
    await save({ ...vault, data: { ...vault.data, credentials } });
    setModal({ open: false, edit: null });
    showToast("저장되었습니다");
  }, [vault, save, showToast]);

  const remove = useCallback(async (id: string) => {
    if (!vault) return;
    if (!confirm("이 자격증명을 삭제할까요?")) return;
    const credentials = vault.data.credentials.filter((x) => x.id !== id);
    await save({ ...vault, data: { ...vault.data, credentials } });
    showToast("삭제되었습니다");
  }, [vault, save, showToast]);

  const toggleFav = useCallback(async (id: string) => {
    if (!vault) return;
    const credentials = vault.data.credentials.map((x) =>
      x.id === id ? { ...x, favorite: !x.favorite } : x
    );
    await save({ ...vault, data: { ...vault.data, credentials } });
  }, [vault, save]);

  const copy = useCallback(async (text: string, what: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${what} 복사됨 · 20초 후 자동 삭제`);
      window.clearTimeout(clipTimer.current);
      clipTimer.current = window.setTimeout(() => {
        navigator.clipboard.writeText("").catch(() => {});
      }, CLIPBOARD_CLEAR_MS);
    } catch {
      showToast("클립보드 접근 실패");
    }
  }, [showToast]);

  const doExport = () => {
    const blob = exportBlob();
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([blob], { type: "application/json" }));
    a.download = `keyvault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast("암호화 백업이 내보내졌습니다");
  };

  const doImport = async (file: File) => {
    try {
      importBlob(await file.text());
      showToast("백업을 가져왔습니다. 마스터 비밀번호로 잠금 해제하세요.");
      lock();
    } catch {
      showToast("가져오기 실패: 올바른 백업 파일이 아닙니다");
    }
  };

  if (!vault) return <LockScreen onUnlocked={setVault} />;

  const all = vault.data.credentials;
  const filtered = all
    .filter((c) => (cat === "all" ? true : cat === "fav" ? c.favorite : c.category === cat))
    .filter((c) => {
      const q = query.toLowerCase();
      return !q || c.title.toLowerCase().includes(q) || c.username.toLowerCase().includes(q) || (c.url ?? "").toLowerCase().includes(q);
    });

  const countFor = (id: Category | "all" | "fav") =>
    id === "all" ? all.length : id === "fav" ? all.filter((c) => c.favorite).length : all.filter((c) => c.category === id).length;

  return (
    <div className="min-h-screen bg-[#022c22] text-[#ecfdf5] flex">
      {toast && <Toast msg={toast} />}
      {modal.open && (
        <CredentialModal initial={modal.edit} onSave={upsert} onClose={() => setModal({ open: false, edit: null })} />
      )}
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = ""; }} />

      {/* 사이드바 */}
      <aside className="w-72 bg-black/40 border-r border-white/5 flex flex-col p-6 shrink-0">
        <div className="flex items-center gap-3 mb-10">
          <div className="bg-primary-600 p-2.5 rounded-2xl shadow-xl shadow-primary-900/50 rotate-2">
            <Shield size={26} className="text-white fill-white/10" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tighter gradient-text">KeyVault</h1>
            <p className="text-[9px] font-bold text-emerald-500/40 tracking-[0.25em] uppercase">Zero-Knowledge</p>
          </div>
        </div>

        <button onClick={() => setModal({ open: true, edit: null })}
          className="w-full bg-primary-600 hover:bg-primary-500 text-white py-3 rounded-xl font-black flex items-center justify-center gap-2 shadow-lg shadow-primary-900/40 mb-6">
          <Plus size={18} /> 새 자격증명
        </button>

        <nav className="flex-1 space-y-1 overflow-y-auto custom-scrollbar -mr-2 pr-2">
          <CatItem label="전체" active={cat === "all"} count={countFor("all")} onClick={() => setCat("all")} icon={<KeyRound size={16} />} />
          <CatItem label="즐겨찾기" active={cat === "fav"} count={countFor("fav")} onClick={() => setCat("fav")} icon={<Star size={16} />} />
          <div className="h-px bg-white/5 my-2" />
          {CATEGORIES.map((c) => (
            <CatItem key={c.id} label={c.label} active={cat === c.id} count={countFor(c.id)} onClick={() => setCat(c.id)} />
          ))}
        </nav>

        <div className="mt-4 pt-4 border-t border-white/5 space-y-1">
          <SideBtn onClick={doExport} icon={<Download size={16} />} label="백업 내보내기" />
          <SideBtn onClick={() => fileRef.current?.click()} icon={<Upload size={16} />} label="백업 가져오기 (폰 이동)" />
          <SideBtn onClick={lock} icon={<LogOut size={16} />} label="잠금" tone="red" />
        </div>
      </aside>

      {/* 메인 */}
      <main className="flex-1 h-screen overflow-y-auto custom-scrollbar">
        <header className="sticky top-0 z-30 bg-[#022c22]/80 backdrop-blur-xl px-10 py-6 border-b border-white/5">
          <div className="relative max-w-2xl">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-400/40" />
            <input value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="서비스, 아이디, URL 검색..."
              className="w-full bg-black/40 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white outline-none focus:border-primary-500 transition-colors" />
          </div>
        </header>

        <div className="px-10 py-8 space-y-8 max-w-6xl">
          <AuditPanel vault={vault.data} />

          {filtered.length === 0 ? (
            <div className="glass-morphism p-16 text-center border border-white/5">
              <KeyRound size={48} className="mx-auto text-emerald-500/30 mb-4" />
              <p className="text-emerald-300/50 font-bold">
                {all.length === 0 ? "아직 저장된 자격증명이 없습니다. '새 자격증명'으로 시작하세요." : "검색 결과가 없습니다."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.map((c) => (
                <CredentialCard key={c.id} cred={c} onCopy={copy}
                  onEdit={() => setModal({ open: true, edit: c })}
                  onDelete={() => remove(c.id)} onToggleFav={() => toggleFav(c.id)} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function CatItem({ label, active, count, onClick, icon }: { label: string; active: boolean; count: number; onClick: () => void; icon?: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${active ? "bg-primary-600 text-white shadow-lg shadow-primary-900/30" : "text-emerald-300/50 hover:text-emerald-200 hover:bg-white/5"}`}>
      {icon && <span className={active ? "opacity-100" : "opacity-50"}>{icon}</span>}
      <span className="flex-1 text-left">{label}</span>
      <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${active ? "bg-white/20" : "bg-white/5 text-emerald-300/40"}`}>{count}</span>
    </button>
  );
}

function SideBtn({ onClick, icon, label, tone }: { onClick: () => void; icon: React.ReactNode; label: string; tone?: string }) {
  return (
    <button onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${tone === "red" ? "text-red-400/60 hover:text-red-400 hover:bg-red-500/5" : "text-emerald-300/50 hover:text-emerald-200 hover:bg-white/5"}`}>
      {icon} <span className="text-left">{label}</span>
    </button>
  );
}
