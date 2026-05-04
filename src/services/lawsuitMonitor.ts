import type {
    LawsuitCase,
    LawsuitDiff,
    LawsuitEvent,
    LawsuitSnapshot,
} from "../types/lawsuit";

const SNAPSHOT_KEY = "unicornGuard.lawsuit.morningSnapshot";
const MORNING_CUTOFF_HOUR_KST = 12;

const SEED_CASES: LawsuitCase[] = [
    {
        caseNumber: "2025가합10421",
        court: "서울중앙지방법원 제13민사부",
        caseName: "AI 모델 학습데이터 저작권 침해 손해배상",
        plaintiff: "(주)코리아미디어그룹",
        defendant: "Unicorn Guard Inc.",
        status: "변론준비기일 지정",
        nextHearing: "2026-05-21 14:00",
        events: [
            { date: "2026-04-12", description: "소장 접수" },
            { date: "2026-04-19", description: "피고 답변서 제출" },
            { date: "2026-05-02", description: "변론준비기일 지정 통지" },
        ],
        fetchedAt: new Date().toISOString(),
    },
    {
        caseNumber: "2025가단55678",
        court: "수원지방법원 안양지원",
        caseName: "개인정보 유출 관련 손해배상",
        plaintiff: "김○○ 외 32명",
        defendant: "Unicorn Guard Inc.",
        status: "1심 진행중",
        nextHearing: "2026-05-08 10:30",
        events: [
            { date: "2026-03-04", description: "소장 접수" },
            { date: "2026-03-25", description: "답변서 제출" },
            { date: "2026-04-22", description: "제1차 변론기일 진행" },
        ],
        fetchedAt: new Date().toISOString(),
    },
];

const eventKey = (e: LawsuitEvent) => `${e.date}|${e.description}`;

const todayMorningCutoffISO = (): string => {
    const now = new Date();
    const cutoff = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        MORNING_CUTOFF_HOUR_KST,
        0,
        0,
        0
    );
    return cutoff.toISOString();
};

const loadStoredSnapshot = (): LawsuitSnapshot | null => {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw) as LawsuitSnapshot;
    } catch {
        return null;
    }
};

const saveSnapshot = (snapshot: LawsuitSnapshot) => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
};

const cloneAsBaseline = (cases: LawsuitCase[]): LawsuitCase[] =>
    cases.map((c) => ({
        ...c,
        events: c.events.map((e) => ({ ...e })),
    }));

const stripTodayEvents = (cases: LawsuitCase[]): LawsuitCase[] => {
    const today = new Date().toISOString().slice(0, 10);
    return cases.map((c) => ({
        ...c,
        events: c.events.filter((e) => e.date < today),
    }));
};

export const fetchLatestCases = async (): Promise<LawsuitCase[]> => {
    const fetchedAt = new Date().toISOString();
    const today = new Date().toISOString().slice(0, 10);

    const liveCases: LawsuitCase[] = SEED_CASES.map((base) => ({
        ...base,
        fetchedAt,
        events: [...base.events],
    }));

    liveCases[0].status = "변론준비기일 진행 완료 — 다음 기일 통지";
    liveCases[0].nextHearing = "2026-06-04 14:00";
    liveCases[0].events.push({
        date: today,
        description:
            "변론준비기일 진행, 쟁점정리 완료. 추가 서증 제출 명령 (피고 측, 5/18까지).",
    });

    liveCases[1].events.push({
        date: today,
        description: "원고 측 준비서면(2) 제출 — 청구취지 일부 확장",
    });

    return liveCases;
};

export const ensureMorningBaseline = (
    fallbackCases: LawsuitCase[]
): LawsuitSnapshot => {
    const stored = loadStoredSnapshot();
    const cutoff = todayMorningCutoffISO();

    if (stored && stored.takenAt <= cutoff) {
        return stored;
    }

    const baseline: LawsuitSnapshot = {
        takenAt: new Date(
            new Date().setHours(MORNING_CUTOFF_HOUR_KST - 3, 0, 0, 0)
        ).toISOString(),
        cases: stripTodayEvents(cloneAsBaseline(fallbackCases)).map((c) => ({
            ...c,
            status: c.caseNumber === "2025가합10421" ? "변론준비기일 지정" : c.status,
            nextHearing:
                c.caseNumber === "2025가합10421" ? "2026-05-21 14:00" : c.nextHearing,
        })),
    };

    saveSnapshot(baseline);
    return baseline;
};

export const diffSinceMorning = (
    baseline: LawsuitSnapshot,
    current: LawsuitCase[]
): LawsuitDiff[] => {
    const baselineByNumber = new Map(
        baseline.cases.map((c) => [c.caseNumber, c])
    );

    return current.map((curr) => {
        const base = baselineByNumber.get(curr.caseNumber);
        if (!base) {
            return {
                caseNumber: curr.caseNumber,
                caseName: curr.caseName,
                court: curr.court,
                statusChanged: { from: "(신규 등록)", to: curr.status },
                hearingChanged: { from: null, to: curr.nextHearing },
                newEvents: curr.events,
            };
        }

        const baseEventKeys = new Set(base.events.map(eventKey));
        const newEvents = curr.events.filter((e) => !baseEventKeys.has(eventKey(e)));

        return {
            caseNumber: curr.caseNumber,
            caseName: curr.caseName,
            court: curr.court,
            statusChanged:
                base.status !== curr.status
                    ? { from: base.status, to: curr.status }
                    : null,
            hearingChanged:
                base.nextHearing !== curr.nextHearing
                    ? { from: base.nextHearing, to: curr.nextHearing }
                    : null,
            newEvents,
        };
    });
};

export const hasChanges = (diff: LawsuitDiff): boolean =>
    Boolean(diff.statusChanged || diff.hearingChanged || diff.newEvents.length);
