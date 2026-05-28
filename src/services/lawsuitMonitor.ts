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

const fetchedAt = () => new Date().toISOString();

const HILLSTATE_BASE = (overrides: Partial<LawsuitCase>): LawsuitCase => ({
    caseNumber: "2026가단47517",
    court: "서울중앙지방법원 민사37단독",
    caseName: "[전자]채무부존재확인 등 청구의 소 — 힐스테이트 삼성",
    plaintiff: "김영찬",
    defendant: "신한자산신탁 / 디에이치개발 / 한국투자저축은행",
    contractDate: "2022-07",
    status: "송달 진행 중",
    nextHearing: null,
    serviceStatus: "송달중",
    legalBasis: [],
    evidenceChecklist: [],
    internalReviewer: "윤준원 주임 (로윈)",
    counselReviewer: "김민중 변호사 (법무법인 로윈)",
    counselReviewStatus: "검토중",
    events: [],
    fetchedAt: fetchedAt(),
    ...overrides,
});

const DIOPERA_BASE = (overrides: Partial<LawsuitCase>): LawsuitCase => ({
    caseNumber: "2026가단47511",
    court: "서울중앙지방법원 민사45단독",
    caseName: "[전자]채무부존재확인 등 청구의 소 — 디오페라 서초",
    plaintiff: "김영찬",
    defendant: "하나자산신탁 / 한백에셋 / ㈜코우드 / 바로저축은행",
    contractDate: "2022-06",
    status: "송달 진행 중",
    nextHearing: null,
    serviceStatus: "송달중",
    legalBasis: [],
    evidenceChecklist: [],
    internalReviewer: "윤준원 주임 (로윈)",
    counselReviewer: "김민중 변호사 (법무법인 로윈)",
    counselReviewStatus: "검토중",
    events: [],
    fetchedAt: fetchedAt(),
    ...overrides,
});

const COMMON_LEGAL_BASIS = [
    "건축물의 분양에 관한 법률 §8② (계약금 선납 금지 — 강행법규) ★★★★★",
    "건분법 §12 (위반 시 과태료 1억원 이하 + 계약금 반환 의무)",
    "표시·광고의 공정화에 관한 법률 §3 (허위·과장광고 금지)",
    "약관규제법 §3·§5·§6 (소자 인쇄·중요사항 누락)",
    "대법원 2025.12.24. 선고 2025다215248 (시정명령 시 위반 경중 불문 약정해제권 인정)",
];

// ====================================================================
// BASELINE (오전 베이스라인 — 5/3 시점: 송달 도달 결과 미반영 상태)
// ====================================================================
const BASELINE_CASES: LawsuitCase[] = [
    HILLSTATE_BASE({
        status: "송달 발송 완료, 도달 결과 미반영",
        serviceStatus: "송달중",
        legalBasis: COMMON_LEGAL_BASIS,
        evidenceChecklist: [
            {
                name: "계약금 선납 거래내역 (07.06 밤 + 07.07 02:01)",
                status: "보유",
                note: "신한자산신탁 입금 — 계약일 전 수령",
            },
            {
                name: "분양광고 정정공고 (2026.03.11)",
                status: "보유",
                note: "시행사 자기 자백",
            },
            {
                name: "위례신사선 허위광고 자료 (홈페이지 캡처)",
                status: "보유",
            },
            { name: "토지거래허가구역 미표기 분양공고", status: "보유" },
            { name: "GTX-A/C 광고 팸플릿", status: "보유" },
            {
                name: "정보공개청구 결과 (강남구청 최선주 주무관)",
                status: "보유",
            },
            { name: "홈페이지 캡처 25장 + HTML", status: "보유" },
        ],
        counselReviewStatus: "검토중",
        events: [
            { date: "2022-07-06", description: "계약금 선납 1차 (신한자산신탁 야간 입금) — §8② 위반 결정적 증거" },
            { date: "2022-07-07", description: "계약금 선납 2차 (02:01) → 같은 날 분양계약 체결" },
            { date: "2026-03-11", description: "시행사 자진 정정공고 (신탁사 미표기 자인)" },
            { date: "2026-04-21", description: "법무법인 로윈 (김민중 변호사) 선임" },
            { date: "2026-04-24", description: "서울중앙지법 소장 접수 (2026가단47517) — 민사37단독 배당" },
            { date: "2026-04-29", description: "로윈 ↔ 한국투자저축은행 통화 — \"인지, 자료 확인\" 답변 + 대출 연장 협의" },
            { date: "2026-04-30", description: "피고 3명 전원 발송 (신한자산신탁/디에이치개발/한국투자저축은행) — 1차 만기 당일" },
        ],
    }),
    DIOPERA_BASE({
        status: "3/4 도달 확정, 코우드 미반영",
        serviceStatus: "송달중",
        legalBasis: COMMON_LEGAL_BASIS,
        evidenceChecklist: [
            {
                name: "계약금 선납 거래내역 (06.17, 계약일 06.20 3일 전)",
                status: "보유",
                note: "하나자산신탁 입금 — §8② 위반",
            },
            {
                name: "허위 주소 (세움터 1593-1 vs 홈페이지 159-31)",
                status: "보유",
                note: "객관적 허위 — 별개 지번",
            },
            {
                name: "한백에셋 감사보고서 (104실 미분양)",
                status: "보유",
                note: "수량적 허위",
            },
            { name: "트리플역세권 거리 미표기", status: "보유" },
            { name: "계약서 소자 인쇄 원본", status: "보유" },
            { name: "조선경제 신문광고 사진", status: "보유" },
            {
                name: "정보공개청구 결과 (서초구청 배수빈)",
                status: "보유",
            },
            { name: "홈페이지 캡처 14장", status: "보유" },
        ],
        counselReviewStatus: "검토중",
        events: [
            { date: "2022-06-17", description: "계약금 선납 (하나자산신탁) — 계약일 3일 전 §8② 위반" },
            { date: "2022-06-20", description: "분양계약 체결" },
            { date: "2026-04-21", description: "법무법인 로윈 (김민중 변호사) 선임" },
            { date: "2026-04-24", description: "서울중앙지법 소장 접수 (2026가단47511) — 민사45단독 배당" },
            { date: "2026-04-27", description: "피고 4명 전원 발송 (하나자산신탁/한백에셋/코우드/바로저축은행)" },
            { date: "2026-04-30", description: "피고1 하나자산신탁·피고2 한백에셋·피고4 바로저축은행 도달 확정" },
        ],
    }),
];

// ====================================================================
// LIVE (현재 — 2026-05-08 마지막 동기화 기준)
// ====================================================================
const LIVE_CASES: LawsuitCase[] = [
    HILLSTATE_BASE({
        status: "송달 완료 — 답변서 대기",
        serviceStatus: "송달완료",
        legalBasis: COMMON_LEGAL_BASIS,
        evidenceChecklist: [
            {
                name: "계약금 선납 거래내역 (07.06 밤 + 07.07 02:01)",
                status: "보유",
                note: "신한자산신탁 입금 — 계약일 전 수령",
            },
            {
                name: "분양광고 정정공고 (2026.03.11)",
                status: "보유",
                note: "시행사 자기 자백",
            },
            {
                name: "위례신사선 허위광고 자료 (홈페이지 캡처)",
                status: "보유",
            },
            { name: "토지거래허가구역 미표기 분양공고", status: "보유" },
            { name: "GTX-A/C 광고 팸플릿", status: "보유" },
            {
                name: "정보공개청구 결과 (강남구청 최선주 주무관)",
                status: "보유",
            },
            { name: "홈페이지 캡처 25장 + HTML", status: "보유" },
        ],
        counselReviewStatus: "검토중",
        events: [
            { date: "2022-07-06", description: "계약금 선납 1차 (신한자산신탁 야간 입금) — §8② 위반 결정적 증거" },
            { date: "2022-07-07", description: "계약금 선납 2차 (02:01) → 같은 날 분양계약 체결" },
            { date: "2026-03-11", description: "시행사 자진 정정공고 (신탁사 미표기 자인)" },
            { date: "2026-04-21", description: "법무법인 로윈 (김민중 변호사) 선임" },
            { date: "2026-04-24", description: "서울중앙지법 소장 접수 (2026가단47517) — 민사37단독 배당" },
            { date: "2026-04-29", description: "로윈 ↔ 한국투자저축은행 통화 — \"인지, 자료 확인\" 답변 + 대출 연장 협의" },
            { date: "2026-04-30", description: "피고 3명 전원 발송 (신한자산신탁/디에이치개발/한국투자저축은행) — 1차 만기 당일" },
            { date: "2026-05-04", description: "✅ 피고 3명 전원 도달 확정 (D+4)" },
            { date: "2026-05-06", description: "한국투자저축은행 등기 통지 도달 — 기한이익상실 통지서 + 법적절차수예정통지장" },
            { date: "2026-05-07", description: "윤준원 주임 카톡 — 모든 피고 정상 도달 확정 보고" },
        ],
    }),
    DIOPERA_BASE({
        status: "송달 완료 — 답변서 대기 (피고3 코우드 D+9 도달)",
        serviceStatus: "송달완료",
        legalBasis: COMMON_LEGAL_BASIS,
        evidenceChecklist: [
            {
                name: "계약금 선납 거래내역 (06.17, 계약일 06.20 3일 전)",
                status: "보유",
                note: "하나자산신탁 입금 — §8② 위반",
            },
            {
                name: "허위 주소 (세움터 1593-1 vs 홈페이지 159-31)",
                status: "보유",
                note: "객관적 허위 — 별개 지번",
            },
            {
                name: "한백에셋 감사보고서 (104실 미분양)",
                status: "보유",
                note: "수량적 허위",
            },
            { name: "트리플역세권 거리 미표기", status: "보유" },
            { name: "계약서 소자 인쇄 원본", status: "보유" },
            { name: "조선경제 신문광고 사진", status: "보유" },
            {
                name: "정보공개청구 결과 (서초구청 배수빈)",
                status: "보유",
            },
            { name: "홈페이지 캡처 14장", status: "보유" },
        ],
        counselReviewStatus: "검토중",
        events: [
            { date: "2022-06-17", description: "계약금 선납 (하나자산신탁) — 계약일 3일 전 §8② 위반" },
            { date: "2022-06-20", description: "분양계약 체결" },
            { date: "2026-04-21", description: "법무법인 로윈 (김민중 변호사) 선임" },
            { date: "2026-04-24", description: "서울중앙지법 소장 접수 (2026가단47511) — 민사45단독 배당" },
            { date: "2026-04-27", description: "피고 4명 전원 발송 (하나자산신탁/한백에셋/코우드/바로저축은행)" },
            { date: "2026-04-30", description: "피고1 하나자산신탁·피고2 한백에셋·피고4 바로저축은행 도달 확정 (D+3)" },
            { date: "2026-05-06", description: "✅ 피고3 ㈜코우드 도달 확정 (D+9) — 답변서 기한 2026.06.05" },
            { date: "2026-05-12", description: "자동조회 v3.1 실행 — 피고 4명 전원 도달 확정 보고" },
        ],
    }),
];

const eventKey = (e: LawsuitEvent) => `${e.date}|${e.description}`;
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
    const baselineByName = new Map(
        baseline.cases.map((c) => [c.caseName, c])
    );

    return current.map((curr) => {
        const base = baselineByName.get(curr.caseName);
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
