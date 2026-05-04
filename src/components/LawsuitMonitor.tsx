import { useEffect, useMemo, useState } from "react";
import {
    Gavel,
    RefreshCw,
    AlertTriangle,
    Calendar,
    FileText,
    Sparkles,
    CheckCircle2,
} from "lucide-react";
import {
    diffSinceMorning,
    ensureMorningBaseline,
    fetchLatestCases,
    hasChanges,
} from "../services/lawsuitMonitor";
import type { LawsuitCase, LawsuitDiff, LawsuitSnapshot } from "../types/lawsuit";

const formatDateTime = (iso: string) =>
    new Date(iso).toLocaleString("ko-KR", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });

const LawsuitMonitor = () => {
    const [cases, setCases] = useState<LawsuitCase[]>([]);
    const [baseline, setBaseline] = useState<LawsuitSnapshot | null>(null);
    const [loading, setLoading] = useState(false);
    const [lastSync, setLastSync] = useState<string | null>(null);

    const refresh = async () => {
        setLoading(true);
        try {
            const latest = await fetchLatestCases();
            const morning = ensureMorningBaseline(latest);
            setBaseline(morning);
            setCases(latest);
            setLastSync(new Date().toISOString());
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        refresh();
    }, []);

    const diffs: LawsuitDiff[] = useMemo(() => {
        if (!baseline) return [];
        return diffSinceMorning(baseline, cases);
    }, [baseline, cases]);

    const totalChanges = diffs.filter(hasChanges).length;

    return (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <header className="glass-morphism p-10 border border-white/5 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="flex items-start gap-5">
                    <div className="bg-primary-600 p-4 rounded-2xl shadow-2xl shadow-primary-900/40">
                        <Gavel size={28} className="text-white" />
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-emerald-500/40 uppercase tracking-[0.3em] mb-2">
                            Court Litigation Monitor
                        </p>
                        <h2 className="text-3xl font-black tracking-tight text-white mb-2">
                            법원 소송 자동 모니터링
                        </h2>
                        <p className="text-emerald-100/50 text-sm font-medium">
                            사건번호는 시스템이 자동 수신합니다 · 오늘 오전(KST 12:00) 이후
                            변경 사항을 강조 표시합니다.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <p className="text-[10px] font-black text-emerald-500/40 uppercase tracking-widest mb-1">
                            오전 이후 변동
                        </p>
                        <p className="text-3xl font-black text-primary-400 italic">
                            {totalChanges}건
                        </p>
                        {lastSync && (
                            <p className="text-[10px] text-emerald-500/40 font-bold mt-1">
                                마지막 동기화 {formatDateTime(lastSync)}
                            </p>
                        )}
                    </div>
                    <button
                        onClick={refresh}
                        disabled={loading}
                        className="bg-primary-600 hover:bg-primary-500 disabled:bg-white/10 text-white px-6 py-4 rounded-2xl font-black text-sm transition-all shadow-xl shadow-primary-900/40 flex items-center gap-2"
                    >
                        <RefreshCw
                            size={18}
                            className={loading ? "animate-spin" : ""}
                        />
                        재조회
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {cases.map((c) => {
                    const diff = diffs.find((d) => d.caseNumber === c.caseNumber);
                    const changed = diff ? hasChanges(diff) : false;

                    return (
                        <article
                            key={c.caseNumber}
                            className={`glass-morphism p-8 border transition-all ${
                                changed
                                    ? "border-primary-500/40 shadow-[0_0_30px_rgba(16,185,129,0.15)]"
                                    : "border-white/5"
                            }`}
                        >
                            <div className="flex items-start justify-between gap-4 mb-6">
                                <div>
                                    <p className="text-[10px] font-black text-emerald-500/40 uppercase tracking-[0.25em] mb-1">
                                        {c.court}
                                    </p>
                                    <h3 className="text-xl font-black text-white mb-1 leading-snug">
                                        {c.caseName}
                                    </h3>
                                    <p className="text-xs font-bold text-emerald-300/70 tracking-wider">
                                        {c.caseNumber}
                                    </p>
                                </div>
                                {changed ? (
                                    <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest bg-primary-500/15 text-primary-300 px-3 py-1.5 rounded-full border border-primary-500/30">
                                        <Sparkles size={12} /> 신규 변동
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest bg-emerald-500/10 text-emerald-300/70 px-3 py-1.5 rounded-full border border-emerald-500/20">
                                        <CheckCircle2 size={12} /> 변동 없음
                                    </span>
                                )}
                            </div>

                            <dl className="grid grid-cols-2 gap-4 mb-6 text-sm">
                                <div>
                                    <dt className="text-[10px] font-black text-emerald-500/40 uppercase tracking-widest mb-1">
                                        원고
                                    </dt>
                                    <dd className="text-emerald-100 font-bold">
                                        {c.plaintiff}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-[10px] font-black text-emerald-500/40 uppercase tracking-widest mb-1">
                                        피고
                                    </dt>
                                    <dd className="text-emerald-100 font-bold">
                                        {c.defendant}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-[10px] font-black text-emerald-500/40 uppercase tracking-widest mb-1">
                                        진행 상태
                                    </dt>
                                    <dd className="text-emerald-100 font-bold">
                                        {c.status}
                                        {diff?.statusChanged && (
                                            <span className="ml-2 text-[10px] text-primary-400 font-black">
                                                ← {diff.statusChanged.from}
                                            </span>
                                        )}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-[10px] font-black text-emerald-500/40 uppercase tracking-widest mb-1">
                                        다음 기일
                                    </dt>
                                    <dd className="text-emerald-100 font-bold flex items-center gap-2">
                                        <Calendar size={14} className="text-primary-400" />
                                        {c.nextHearing ?? "-"}
                                        {diff?.hearingChanged && (
                                            <span className="ml-2 text-[10px] text-primary-400 font-black">
                                                ← {diff.hearingChanged.from ?? "-"}
                                            </span>
                                        )}
                                    </dd>
                                </div>
                            </dl>

                            {diff && diff.newEvents.length > 0 && (
                                <section className="mb-6 p-5 bg-primary-500/5 border border-primary-500/20 rounded-2xl">
                                    <h4 className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-primary-300 mb-3">
                                        <AlertTriangle size={14} />
                                        오전 이후 신규 진행
                                    </h4>
                                    <ul className="space-y-2">
                                        {diff.newEvents.map((e, i) => (
                                            <li
                                                key={`${e.date}-${i}`}
                                                className="text-sm text-emerald-50 leading-relaxed"
                                            >
                                                <span className="text-primary-300 font-black mr-2">
                                                    {e.date}
                                                </span>
                                                {e.description}
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            )}

                            <section>
                                <h4 className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-emerald-500/50 mb-3">
                                    <FileText size={14} /> 진행 내역
                                </h4>
                                <ul className="space-y-2">
                                    {c.events
                                        .slice()
                                        .reverse()
                                        .map((e, i) => (
                                            <li
                                                key={`${e.date}-${i}`}
                                                className="text-sm text-emerald-100/70 flex gap-3"
                                            >
                                                <span className="text-emerald-500/40 font-bold shrink-0">
                                                    {e.date}
                                                </span>
                                                <span>{e.description}</span>
                                            </li>
                                        ))}
                                </ul>
                            </section>
                        </article>
                    );
                })}
            </div>

            {baseline && (
                <p className="text-[10px] text-emerald-500/30 font-bold tracking-widest text-center">
                    오전 베이스라인 스냅샷 시점: {formatDateTime(baseline.takenAt)}
                </p>
            )}
        </div>
    );
};

export default LawsuitMonitor;
