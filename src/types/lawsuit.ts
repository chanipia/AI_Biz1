export type EvidenceStatus = "보유" | "확인필요" | "미보유";
export type CounselReviewStatus = "미검토" | "검토중" | "완료";
export type ServiceStatus =
    | "송달완료"
    | "송달중"
    | "공시송달"
    | "재송달요청"
    | "해당없음";

export interface EvidenceItem {
    name: string;
    status: EvidenceStatus;
    location?: string;
    note?: string;
}

export interface LawsuitEvent {
    date: string;
    description: string;
}

export interface LawsuitCase {
    caseNumber: string;
    court: string;
    caseName: string;
    plaintiff: string;
    defendant: string;
    contractDate: string;
    status: string;
    nextHearing: string | null;
    serviceStatus: ServiceStatus;
    legalBasis: string[];
    evidenceChecklist: EvidenceItem[];
    internalReviewer: string;
    counselReviewer: string;
    counselReviewStatus: CounselReviewStatus;
    events: LawsuitEvent[];
    fetchedAt: string;
}

export interface LawsuitSnapshot {
    takenAt: string;
    cases: LawsuitCase[];
}

export interface LawsuitDiff {
    caseNumber: string;
    caseName: string;
    court: string;
    statusChanged: { from: string; to: string } | null;
    hearingChanged: { from: string | null; to: string | null } | null;
    serviceStatusChanged: { from: ServiceStatus; to: ServiceStatus } | null;
    counselReviewChanged: {
        from: CounselReviewStatus;
        to: CounselReviewStatus;
    } | null;
    newLegalBasis: string[];
    evidenceProgressChanged: { from: number; to: number } | null;
    newOrUpgradedEvidence: EvidenceItem[];
    newEvents: LawsuitEvent[];
}
