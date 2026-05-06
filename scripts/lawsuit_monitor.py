"""법원 소송 2건 - 송달 및 변경 확인 (오전 베이스라인 → 현재).

UI 없이 CLI/cron 환경에서도 morning-diff 결과를 출력하기 위한 스크립트.
시드 데이터는 src/services/lawsuitMonitor.ts 와 동일한 의미로 유지됩니다.
실제 법원 시스템 연동은 미구현 — load_live_cases()를 실데이터 어댑터로
교체하면 그대로 동작합니다.

실행:  python3 scripts/lawsuit_monitor.py
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Literal


EvidenceStatus = Literal["보유", "확인필요", "미보유"]
CounselReviewStatus = Literal["미검토", "검토중", "완료"]
ServiceStatus = Literal["송달완료", "송달중", "공시송달", "재송달요청", "해당없음"]


@dataclass
class EvidenceItem:
    name: str
    status: EvidenceStatus
    note: str = ""


@dataclass
class LawsuitEvent:
    date: str
    description: str


@dataclass
class LawsuitCase:
    case_number: str
    court: str
    case_name: str
    plaintiff: str
    defendant: str
    contract_date: str
    status: str
    next_hearing: str | None
    service_status: ServiceStatus
    legal_basis: list[str]
    evidence: list[EvidenceItem]
    internal_reviewer: str
    counsel_reviewer: str
    counsel_review_status: CounselReviewStatus
    events: list[LawsuitEvent] = field(default_factory=list)


TODAY = date.today().isoformat()


def _hillstate_base(**overrides) -> LawsuitCase:
    base = dict(
        case_number="(미등록 — 민원 준비중)",
        court="(관할 미정)",
        case_name="힐스테이트 삼성 분양광고 내진설계 미고지 의혹",
        plaintiff="분양 계약자",
        defendant="시행/시공사 (힐스테이트 삼성)",
        contract_date="2022-07",
        status="민원 준비 / 증거 수집",
        next_hearing=None,
        service_status="해당없음",
        legal_basis=[],
        evidence=[],
        internal_reviewer="윤준원 주임 (로윈)",
        counsel_reviewer="나미라 변호사",
        counsel_review_status="미검토",
        events=[],
    )
    base.update(overrides)
    return LawsuitCase(**base)


def _diopera_base(**overrides) -> LawsuitCase:
    base = dict(
        case_number="(미등록 — 민원 준비중)",
        court="(관할 미정)",
        case_name="디오페라 서초 분양광고 내진설계 미고지 의혹",
        plaintiff="분양 계약자",
        defendant="시행/시공사 (디오페라 서초)",
        contract_date="2022-06",
        status="민원 준비 / 증거 수집",
        next_hearing=None,
        service_status="해당없음",
        legal_basis=[],
        evidence=[],
        internal_reviewer="윤준원 주임 (로윈)",
        counsel_reviewer="나미라 변호사",
        counsel_review_status="미검토",
        events=[],
    )
    base.update(overrides)
    return LawsuitCase(**base)


def load_baseline_cases() -> list[LawsuitCase]:
    """오전(KST 12:00 이전) 베이스라인 상태."""
    return [
        _hillstate_base(
            evidence=[
                EvidenceItem("원본 분양광고 자료 (2022.07)", "확인필요"),
                EvidenceItem("정정공고 사본", "확인필요"),
                EvidenceItem("분양계약서 원본", "확인필요"),
                EvidenceItem("건분법 §6②·§12 PDF (국가법령정보센터)", "미보유"),
            ],
            events=[
                LawsuitEvent("2026-04-28", "내진설계 미고지 가능성 내부 제기"),
            ],
        ),
        _diopera_base(
            evidence=[
                EvidenceItem(
                    "조선경제 신문광고 사진 (2022.06)",
                    "보유",
                    note="사용자 보유 자료",
                ),
                EvidenceItem("분양계약서 원본", "확인필요"),
                EvidenceItem("건분법 §6²·§12 PDF (국가법령정보센터)", "미보유"),
            ],
            events=[
                LawsuitEvent("2026-04-28", "신문광고 사진 확보, 광고 문구 검토 시작"),
            ],
        ),
    ]


def load_live_cases() -> list[LawsuitCase]:
    """현재 시점(오늘 오전 이후 변동 반영) 상태.

    실데이터 연동 시 이 함수를 외부 소스(법원 시스템 어댑터, Firestore 등)에서
    LawsuitCase 리스트를 받아 반환하도록 교체.
    """
    return [
        _hillstate_base(
            legal_basis=[
                "건축물의 분양에 관한 법률 §6② (분양광고 의무 기재 — 내진설계 등)",
                "건분법 §12 (위반 시 과태료)",
            ],
            evidence=[
                EvidenceItem("원본 분양광고 자료 (2022.07)", "확인필요"),
                EvidenceItem("정정공고 사본", "확인필요"),
                EvidenceItem("분양계약서 원본", "확인필요"),
                EvidenceItem(
                    "건분법 §6²·§12 PDF (국가법령정보센터)",
                    "미보유",
                    note="민원 첨부용 다운로드 필요",
                ),
            ],
            events=[
                LawsuitEvent("2026-04-28", "내진설계 미고지 가능성 내부 제기"),
                LawsuitEvent(
                    TODAY,
                    "윤준원 주임, 건분법 §6② (2017.04.18 개정) 적용 시점·근거 1차 정리 — 2022.07 분양 시점에 유효",
                ),
                LawsuitEvent(
                    TODAY,
                    "원본 분양광고 자료 확보 가능성 점검 요청 (담당 미지정)",
                ),
            ],
        ),
        _diopera_base(
            legal_basis=[
                "건축물의 분양에 관한 법률 §6² (분양광고 의무 기재 — 내진설계 등)",
                "건분법 §12 (위반 시 과태료)",
            ],
            evidence=[
                EvidenceItem(
                    "조선경제 신문광고 사진 (2022.06)",
                    "보유",
                    note="내진설계 항목 명시 여부 시각 확인 필요",
                ),
                EvidenceItem("분양계약서 원본", "확인필요"),
                EvidenceItem(
                    "건분법 §6²·§12 PDF (국가법령정보센터)",
                    "미보유",
                    note="민원 첨부용 다운로드 필요",
                ),
            ],
            events=[
                LawsuitEvent("2026-04-28", "신문광고 사진 확보, 광고 문구 검토 시작"),
                LawsuitEvent(
                    TODAY,
                    "윤준원 주임, 건분법 §6² 적용 시점·근거 1차 정리 — 2022.06 분양 시점에 유효",
                ),
                LawsuitEvent(
                    TODAY,
                    "조선경제 신문광고 사진 내 내진설계 항목 미기재 여부 시각 확인 작업 지정",
                ),
            ],
        ),
    ]


_RANK = {"미보유": 0, "확인필요": 1, "보유": 2}


def evidence_progress(items: list[EvidenceItem]) -> float:
    if not items:
        return 0.0
    owned = sum(1 for i in items if i.status == "보유")
    return owned / len(items)


def diff_case(base: LawsuitCase, curr: LawsuitCase) -> dict:
    base_event_keys = {(e.date, e.description) for e in base.events}
    new_events = [e for e in curr.events if (e.date, e.description) not in base_event_keys]

    base_legal = set(base.legal_basis)
    new_legal = [l for l in curr.legal_basis if l not in base_legal]

    base_ev_by_name = {e.name: e for e in base.evidence}
    upgraded_evidence = []
    for e in curr.evidence:
        prev = base_ev_by_name.get(e.name)
        if prev is None or _RANK[e.status] > _RANK[prev.status]:
            upgraded_evidence.append(e)

    base_progress = evidence_progress(base.evidence)
    curr_progress = evidence_progress(curr.evidence)

    return {
        "case_name": curr.case_name,
        "case_number": curr.case_number,
        "status_changed": (base.status, curr.status) if base.status != curr.status else None,
        "hearing_changed": (
            (base.next_hearing, curr.next_hearing)
            if base.next_hearing != curr.next_hearing
            else None
        ),
        "service_changed": (
            (base.service_status, curr.service_status)
            if base.service_status != curr.service_status
            else None
        ),
        "counsel_changed": (
            (base.counsel_review_status, curr.counsel_review_status)
            if base.counsel_review_status != curr.counsel_review_status
            else None
        ),
        "new_legal_basis": new_legal,
        "evidence_progress": (
            (base_progress, curr_progress) if base_progress != curr_progress else None
        ),
        "evidence_progress_now": curr_progress,
        "upgraded_evidence": upgraded_evidence,
        "new_events": new_events,
        "current_state": curr,
    }


def _line(label: str, value: str) -> str:
    return f"  · {label}: {value}"


def _format_change(label: str, change: tuple | None, *, none_label: str = "변동 없음") -> str:
    if change is None:
        return _line(label, none_label)
    before, after = change
    return _line(label, f"{after}  (← {before})")


def render_report(diffs: list[dict]) -> str:
    lines: list[str] = []
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    lines.append("=" * 72)
    lines.append(f"법원 소송 2건 — 송달 및 변경 확인 리포트  ({now})")
    lines.append("기준: 오늘 오전(KST 12:00) 베이스라인 → 현재")
    lines.append("주의: 데이터는 시스템 시드 — 실제 법원 시스템 조회 결과 아님")
    lines.append("=" * 72)

    total_changed = 0
    for i, d in enumerate(diffs, start=1):
        case = d["current_state"]
        changed = bool(
            d["status_changed"]
            or d["hearing_changed"]
            or d["service_changed"]
            or d["counsel_changed"]
            or d["new_legal_basis"]
            or d["evidence_progress"]
            or d["upgraded_evidence"]
            or d["new_events"]
        )
        if changed:
            total_changed += 1

        marker = "[변동]" if changed else "[동일]"
        lines.append("")
        lines.append(f"{marker}  사건 {i} · {case.case_name}")
        lines.append(f"  사건번호 {case.case_number} · {case.court} · 분양 {case.contract_date}")
        lines.append(f"  당사자: {case.plaintiff}  vs  {case.defendant}")
        lines.append("-" * 72)

        lines.append(_format_change("진행 상태", d["status_changed"]))
        lines.append(_format_change("다음 기일", d["hearing_changed"]))
        lines.append(_format_change("송달 상태", d["service_changed"]))
        lines.append(
            _format_change(
                f"변호사 검토 ({case.counsel_reviewer})", d["counsel_changed"]
            )
        )

        prog = d["evidence_progress"]
        if prog is None:
            pct = round(d["evidence_progress_now"] * 100)
            lines.append(_line("증거 진척도", f"{pct}%  (변동 없음)"))
        else:
            before, after = prog
            lines.append(
                _line(
                    "증거 진척도",
                    f"{round(after*100)}%  (← {round(before*100)}%)",
                )
            )

        if d["new_legal_basis"]:
            lines.append("  · 신규 법적 근거:")
            for l in d["new_legal_basis"]:
                lines.append(f"      [NEW] {l}")
        else:
            lines.append(_line("신규 법적 근거", "없음"))

        if d["upgraded_evidence"]:
            lines.append("  · 증거 상태 갱신:")
            for e in d["upgraded_evidence"]:
                lines.append(f"      [UPDATED] {e.name}  → {e.status}")
        else:
            lines.append(_line("증거 상태 갱신", "없음"))

        if d["new_events"]:
            lines.append("  · 오전 이후 신규 진행:")
            for e in d["new_events"]:
                lines.append(f"      {e.date}  {e.description}")
        else:
            lines.append(_line("오전 이후 신규 진행", "없음"))

    lines.append("")
    lines.append("=" * 72)
    lines.append(f"요약: {len(diffs)}건 중 {total_changed}건 변동 발생")
    lines.append("=" * 72)
    return "\n".join(lines)


def main() -> None:
    baseline = load_baseline_cases()
    live = load_live_cases()
    base_by_name = {c.case_name: c for c in baseline}
    diffs = []
    for curr in live:
        base = base_by_name.get(curr.case_name)
        if base is None:
            base = type(curr)(**{**curr.__dict__, "events": [], "legal_basis": [], "evidence": []})
        diffs.append(diff_case(base, curr))
    print(render_report(diffs))


if __name__ == "__main__":
    main()
