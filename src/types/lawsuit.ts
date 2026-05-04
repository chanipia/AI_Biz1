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
    status: string;
    nextHearing: string | null;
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
    newEvents: LawsuitEvent[];
}
