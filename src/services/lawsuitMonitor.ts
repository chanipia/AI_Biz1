import type {
    CounselReviewStatus,
    EvidenceItem,
    LawsuitCase,
    LawsuitDiff,
    LawsuitEvent,
    LawsuitSnapshot,
    ServiceStatus,
} from "../types/lawsuit";

const SNAPSHOT_KEY = "unicornGuard.lawsuit.morningSnapshot";
const MORNING_CUTOFF_HOUR_KST = 12;
const TODAY = new Date().toISOString().slice(0, 10);

const fetchedAt = () => new Date().toISOString();

const baseHillstate = (overrides: Partial<LawsuitCase>): LawsuitCase => ({
    caseNumber: "(미등록 — 민원 준비중)",
    court: "(관할 미정)",
    caseName: "힐스테이트 삼성 분양광고 내진설계 미고지 의혹",
    plaintiff: "분양 계약자",
    defendant: "시행/시공사 (힐스테이트 삼성)",
    contractDate: "2022-07",
    status: "민원 준비 / 증거 수집",
    nextHearing: null,
    serviceStatus: "해당없음",
    legalBasis: [],
    evidenceChecklist: [],
    internalReviewer: "윤준원 주임 (로윈)",
    counselReviewer: "나미라 변호사",
    counselReviewStatus: "미검토",
    events: [],
    fetchedAt: fetchedAt(),
    ...overrides,
});

const baseDiopera = (overrides: Partial<LawsuitCase>): LawsuitCase => ({
    caseNumber: "(미등록 — 민원 준비중)",
    court: "(관할 미정)",
    caseName: "디오페라 서초 분양광고 내진설계 미고지 의혹",
    plaintiff: "분양 계약자",
    defendant: "시행/시공사 (디오페라 서초)",
    contractDate: "2022-06",
    status: "민원 준비 / 증거 수집",
    nextHearing: null,
    serviceStatus: "해당없음",
    legalBasis: [],
    evidenceChecklist: [],
    internalReviewer: "윤준원 주임 (로윈)",
    counselReviewer: "나미라 변호사",
    counselReviewStatus: "미검토",
    events: [],
    fetchedAt: fetchedAt(),
    ...overrides,
});

const BASELINE_CASES: LawsuitCase[] = [
    baseHillstate({
        evidenceChecklist: [
            { name: "원본 분양광고 자료 (2022.07)", status: "확인필요" },
            { name: "정정공고 사본", status: "확인필요" },
            { name: "분양계약서 원본", status: "확인필요" },
            {
                name: "건분법 §6②·§12 PDF (국가법령정보센터)",
                status: "미보유",
            },
        ],
        events: [
            { date: "2026-04-28", description: "내진설계 미고지 가능성 내부 제기" },
        ],
    }),
    baseDiopera({
        evidenceChecklist: [
            {
                name: "조선경제 신문광고 사진 (2022.06)",
                status: "보유",
                location: "사용자 보유 자료",
            },
            { name: "분양계약서 원본", status: "확인필요" },
            {
                name: "건분법 §6②·§12 PDF (국가법령정보센터)",
                status: "미보유",
            },
        ],
        events: [
            {
                date: "2026-04-28",
                description: "신문광고 사진 확보, 광고 문구 검토 시작",
            },
        ],
    }),
];

const LIVE_CASES: LawsuitCase[] = [
    baseHillstate({
        legalBasis: [
            "건축물의 분양에 관한 법률 §6② (분양광고 의무 기재 — 내진설계 등)",
            "건분법 §12 (위반 시 과태료)",
        ],
        evidenceChecklist: [
            { name: "원본 분양광고 자료 (2022.07)", status: "확인필요" },
            { name: "정정공고 사본", status: "확인필요" },
            { name: "분양계약서 원본", status: "확인필요" },
            {
                name: "건분법 §6②·§12 PDF (국가법령정보센터)",
                status: "미보유",
                note: "민원 첨부용 다운로드 필요",
            },
        ],
        counselReviewStatus: "미검토",
        events: [
            { date: "2026-04-28", description: "내진설계 미고지 가능성 내부 제기" },
            {
                date: TODAY,
                description:
                    "윤준원 주임, 건분법 §6② (2017.04.18 개정) 적용 시점·근거 1차 정리 — 2022.07 분양 시점에 유효",
            },
            {
                date: TODAY,
                description: "원본 분양광고 자료 확보 가능성 점검 요청 (담당 미지정)",
            },
        ],
    }),
    baseDiopera({
        legalBasis: [
            "건축물의 분양에 관한 법률 §6② (분양광고 의무 기재 — 내진설계 등)",
            "건분법 §12 (위반 시 과태료)",
        ],
        evidenceChecklist: [
            {
                name: "조선경제 신문광고 사진 (2022.06)",
                status: "보유",
                location: "사용자 보유 자료",
                note: "내진설계 항목 명시 여부 시각 확인 필요",
            },
            { name: "분양계약서 원본", status: "확인필요" },
            {
                name: "건분법 §6②·§12 PDF (국가법령정보센터)",
                status: "미보유",
                note: "민원 첨부용 다운로드 필요",
            },
        ],
        counselReviewStatus: "미검토",
        events: [
            {
                date: "2026-04-28",
                description: "신문광고 사진 확보, 광고 문구 검토 시작",
            },
            {
                date: TODAY,
                description:
                    "윤준원 주임, 건분법 §6② 적용 시점·근거 1차 정리 — 2022.06 분양 시점에 유효",
            },
            {
                date: TODAY,
                description:
                    "조선경제 신문광고 사진 내 내진설계 항목 미기재 여부 시각 확인 작업 지정",
            },
        ],
    }),
];

const eventKey = (e: LawsuitEvent) => `${e.date}|${e.description}`;
const evidenceKey = (e: EvidenceItem) => `${e.name}|${e.status}`;
const evidenceStatusRank = (s: EvidenceItem["status"]): number =>
    s === "보유" ? 2 : s === "확인필요" ? 1 : 0;

const evidenceProgress = (items: EvidenceItem[]): number => {
    if (items.length === 0) return 0;
    const owned = items.filter((i) => i.status === "보유").length;
    return owned / items.length;
};

const todayMorningCutoffISO = (): string => {
    const now = new Date();
    return new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        MORNING_CUTOFF_HOUR_KST,
        0,
        0,
        0
    ).toISOString();
};

const morningTimestamp = (): string =>
    new Date(
        new Date().setHours(MORNING_CUTOFF_HOUR_KST - 3, 0, 0, 0)
    ).toISOString();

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

export const fetchLatestCases = async (): Promise<LawsuitCase[]> =>
    LIVE_CASES.map((c) => ({
        ...c,
        fetchedAt: fetchedAt(),
        legalBasis: [...c.legalBasis],
        evidenceChecklist: c.evidenceChecklist.map((e) => ({ ...e })),
        events: c.events.map((e) => ({ ...e })),
    }));

export const ensureMorningBaseline = (): LawsuitSnapshot => {
    const stored = loadStoredSnapshot();
    const cutoff = todayMorningCutoffISO();
    if (stored && stored.takenAt <= cutoff) return stored;

    const baseline: LawsuitSnapshot = {
        takenAt: morningTimestamp(),
        cases: BASELINE_CASES.map((c) => ({
            ...c,
            legalBasis: [...c.legalBasis],
            evidenceChecklist: c.evidenceChecklist.map((e) => ({ ...e })),
            events: c.events.map((e) => ({ ...e })),
        })),
    };
    saveSnapshot(baseline);
    return baseline;
};

export const resetMorningBaseline = () => {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(SNAPSHOT_KEY);
};

export const diffSinceMorning = (
    baseline: LawsuitSnapshot,
    current: LawsuitCase[]
): LawsuitDiff[] => {
    const baselineByNumber = new Map(
        baseline.cases.map((c) => [c.caseName, c])
    );

    return current.map((curr) => {
        const base = baselineByNumber.get(curr.caseName);
        if (!base) {
            return {
                caseNumber: curr.caseNumber,
                caseName: curr.caseName,
                court: curr.court,
                statusChanged: { from: "(신규 등록)", to: curr.status },
                hearingChanged: { from: null, to: curr.nextHearing },
                serviceStatusChanged: {
                    from: "해당없음" as ServiceStatus,
                    to: curr.serviceStatus,
                },
                counselReviewChanged: {
                    from: "미검토" as CounselReviewStatus,
                    to: curr.counselReviewStatus,
                },
                newLegalBasis: curr.legalBasis,
                evidenceProgressChanged: {
                    from: 0,
                    to: evidenceProgress(curr.evidenceChecklist),
                },
                newOrUpgradedEvidence: curr.evidenceChecklist,
                newEvents: curr.events,
            };
        }

        const baseEventKeys = new Set(base.events.map(eventKey));
        const newEvents = curr.events.filter(
            (e) => !baseEventKeys.has(eventKey(e))
        );

        const baseLegal = new Set(base.legalBasis);
        const newLegalBasis = curr.legalBasis.filter((l) => !baseLegal.has(l));

        const baseEvidenceMap = new Map(
            base.evidenceChecklist.map((e) => [e.name, e])
        );
        const newOrUpgradedEvidence = curr.evidenceChecklist.filter((e) => {
            const prev = baseEvidenceMap.get(e.name);
            if (!prev) return true;
            return evidenceStatusRank(e.status) > evidenceStatusRank(prev.status);
        });

        const baseProgress = evidenceProgress(base.evidenceChecklist);
        const currProgress = evidenceProgress(curr.evidenceChecklist);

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
            serviceStatusChanged:
                base.serviceStatus !== curr.serviceStatus
                    ? { from: base.serviceStatus, to: curr.serviceStatus }
                    : null,
            counselReviewChanged:
                base.counselReviewStatus !== curr.counselReviewStatus
                    ? {
                          from: base.counselReviewStatus,
                          to: curr.counselReviewStatus,
                      }
                    : null,
            newLegalBasis,
            evidenceProgressChanged:
                baseProgress !== currProgress
                    ? { from: baseProgress, to: currProgress }
                    : null,
            newOrUpgradedEvidence,
            newEvents,
        };
    });
};

export const hasChanges = (diff: LawsuitDiff): boolean =>
    Boolean(
        diff.statusChanged ||
            diff.hearingChanged ||
            diff.serviceStatusChanged ||
            diff.counselReviewChanged ||
            diff.newLegalBasis.length ||
            diff.evidenceProgressChanged ||
            diff.newOrUpgradedEvidence.length ||
            diff.newEvents.length
    );

export const evidenceProgressOf = evidenceProgress;
