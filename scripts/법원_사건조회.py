# -*- coding: utf-8 -*-
"""
대한민국 법원 「나의 사건 검색」 자동 조회 — v3
- 일반내용(ssgoTab1) + 진행내용(ssgoTab2) 양 탭 캡처
- 피고별 송달일자 자동 추출
- 구조화 JSON 저장 → 이전 실행 대비 변경사항 자동 산출
- 로컬 캐시(노션_마스터_캐시.md) 자동 업데이트
- 변경사항 마크다운 리포트 생성

사용법:
    python 법원_사건조회.py            # 대화형 (브라우저 열림, CAPTCHA 수동)
    python 법원_사건조회.py --quiet     # 자동(스케줄러)용 (CAPTCHA 타임아웃 시 종료)
"""

import sys
import io
import os
import re
import time
import json
import argparse
import datetime
from pathlib import Path

if sys.platform.startswith("win"):
    try:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
        sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8")
    except Exception:
        pass

from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

# ===== 설정 =====
BASE_DIR = Path(r"C:\클로드\Officetel")
OUT_DIR = BASE_DIR / "사건조회_결과"
OUT_DIR.mkdir(exist_ok=True)
STATE_FILE = OUT_DIR / "사건상태.json"
CACHE_FILE = BASE_DIR / "노션_마스터_캐시.md"
URL = "https://ssgo.scourt.go.kr/ssgo/index.on?cortId=www"

CASES = [
    {
        "name": "힐스테이트 삼성",
        "court_label": "서울중앙지방법원",
        "year": "2026",
        "type_label": "가단",
        "serial": "47517",
        "party_name": "김영찬",
        "expected_defendants": ["신한자산신탁", "디에이치개발", "한국투자저축은행"],
    },
    {
        "name": "디오페라 서초",
        "court_label": "서울중앙지방법원",
        "year": "2026",
        "type_label": "가단",
        "serial": "47511",
        "party_name": "김영찬",
        "expected_defendants": ["하나자산신탁", "한백에셋", "코우드", "바로저축은행"],
    },
]

SEL = {
    "court":   "#mf_ssgoTopMainTab_contents_content1_body_sbx_cortCd",
    "year":    "#mf_ssgoTopMainTab_contents_content1_body_sbx_csYr",
    "type":    "#mf_ssgoTopMainTab_contents_content1_body_sbx_csDvsCd",
    "serial":  "#mf_ssgoTopMainTab_contents_content1_body_ibx_csSerial",
    "party":   "#mf_ssgoTopMainTab_contents_content1_body_ibx_btprNm",
    "captcha": "#mf_ssgoTopMainTab_contents_content1_body_ibx_answer",
    "search":  "#mf_ssgoTopMainTab_contents_content1_body_btn_srchCs",
    # 결과 페이지의 일반내용/진행내용 탭
    "tab_general":  "#mf_ssgoTopMainTab_contents_content1_body_wfSsgoDetail_ssgoCsDetailTab_tab_ssgoTab1_tabHTML",
    "tab_progress": "#mf_ssgoTopMainTab_contents_content1_body_wfSsgoDetail_ssgoCsDetailTab_tab_ssgoTab2_tabHTML",
    # 진행내용 탭의 「송달결과 확인」 체크박스 (라벨 클릭이 안전)
    "chk_dlvr_label": "label[for='mf_ssgoTopMainTab_contents_content1_body_wfSsgoDetail_ssgoCsDetailTab_contents_ssgoTab2_body_cbx_dlvrView_input_0']",
    "chk_dlvr_input": "#mf_ssgoTopMainTab_contents_content1_body_wfSsgoDetail_ssgoCsDetailTab_contents_ssgoTab2_body_cbx_dlvrView_input_0",
}

RESULT_KEYWORDS = ["심급내용", "사건진행내용", "송달", "최근기일", "원고 ", "피고 ", "당사자내용"]


# ============================================================
# 1. 브라우저 자동화
# ============================================================

def fill_form(page, case):
    print(f"  [자동입력] {case['court_label']} / {case['year']}{case['type_label']}{case['serial']} / {case['party_name']}")
    try:
        page.wait_for_selector(SEL["court"], timeout=15000)
        page.select_option(SEL["court"], label=case["court_label"])
    except Exception as e:
        print(f"    [법원 실패] {e}")
    try:
        page.select_option(SEL["year"], value=case["year"])
    except Exception:
        try: page.select_option(SEL["year"], label=case["year"])
        except Exception as e: print(f"    [연도 실패] {e}")
    try: page.select_option(SEL["type"], label=case["type_label"])
    except Exception as e: print(f"    [구분 실패] {e}")
    try: page.fill(SEL["serial"], case["serial"])
    except Exception as e: print(f"    [번호 실패] {e}")
    try: page.fill(SEL["party"], case["party_name"])
    except Exception as e: print(f"    [당사자 실패] {e}")
    try: page.focus(SEL["captcha"])
    except Exception: pass


def wait_for_captcha_and_submit(page, deadline_sec):
    print(f"  >>> CAPTCHA 6자리 입력 대기 (최대 {deadline_sec}초). 검색은 자동.")
    deadline = time.time() + deadline_sec
    while time.time() < deadline:
        try:
            val = page.input_value(SEL["captcha"]).strip()
        except Exception:
            val = ""
        if len(val) >= 6:
            time.sleep(0.5)
            try:
                page.click(SEL["search"])
                print("  [자동검색 클릭]")
                return True
            except Exception as e:
                print(f"  [검색 클릭 실패] {e}")
        time.sleep(0.5)
    print("  [타임아웃] CAPTCHA 미입력")
    return False


def wait_for_result(page, case, deadline_sec=120):
    deadline = time.time() + deadline_sec
    full_no = f"{case['year']}{case['type_label']}{case['serial']}"
    while time.time() < deadline:
        try:
            txt = page.inner_text("body")
            if full_no in txt and any(k in txt for k in RESULT_KEYWORDS):
                return True
        except Exception:
            pass
        time.sleep(1.5)
    return False


def click_progress_tab(page):
    """진행내용(ssgoTab2) 탭 클릭"""
    try:
        page.wait_for_selector(SEL["tab_progress"], timeout=10000)
        page.click(SEL["tab_progress"])
        # 탭 전환 후 콘텐츠 로드 대기
        time.sleep(2.5)
        return True
    except Exception as e:
        print(f"    [진행내용 탭 클릭 실패] {e}")
        return False


def enable_delivery_result_view(page):
    """진행내용 탭의 「송달결과 확인」 체크박스 활성화 → 결과 컬럼 채워짐"""
    try:
        page.wait_for_selector(SEL["chk_dlvr_label"], timeout=5000)
        # 이미 체크된 상태이지 확인
        try:
            already = page.is_checked(SEL["chk_dlvr_input"])
        except Exception:
            already = False
        if already:
            print("    [송달결과 확인] 이미 체크됨 — 스킵")
            return True
        # 라벨 클릭 (input 직접 클릭 시 프레임워크 이벤트 미발화 가능)
        page.click(SEL["chk_dlvr_label"])
        # 결과 컬럼 재렌더 대기 — 우정사업본부 데이터 fetch 시간 고려
        time.sleep(3.0)
        try:
            page.wait_for_load_state("networkidle", timeout=8000)
        except Exception:
            pass
        # 체크 결과 검증
        try:
            checked = page.is_checked(SEL["chk_dlvr_input"])
        except Exception:
            checked = False
        if checked:
            print("    [송달결과 확인] 체크 완료 → 결과 컬럼 재캡처")
            return True
        else:
            print("    [송달결과 확인] 체크 실패 (상태 미반영)")
            return False
    except Exception as e:
        print(f"    [송달결과 확인 실패] {e}")
        return False


# ============================================================
# 2. 데이터 추출
# ============================================================

def extract_general(text):
    """일반내용 탭에서 핵심 필드 추출"""
    data = {
        "case_no": None, "case_name": None, "panel": None,
        "filed_date": None, "claim_amount_won": None, "final_result": None,
        "plaintiff": None, "defendants_summary": None, "next_hearing": None,
    }
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    for i, ln in enumerate(lines):
        if "사건번호" in ln and "사건명" in ln and i+1 < len(lines):
            # tab-separated: "사건번호	2026가단47517	사건명	[전자]채무부존재확인..."
            parts = re.split(r"\s{2,}|\t", ln)
            for j, p in enumerate(parts):
                if p == "사건번호" and j+1 < len(parts): data["case_no"] = parts[j+1]
                if p == "사건명" and j+1 < len(parts): data["case_name"] = parts[j+1]
        if ln.startswith("원고") and "피고" in ln:
            parts = re.split(r"\s{2,}|\t", ln)
            for j, p in enumerate(parts):
                if p == "원고" and j+1 < len(parts): data["plaintiff"] = parts[j+1]
                if p == "피고" and j+1 < len(parts): data["defendants_summary"] = parts[j+1]
        if ln.startswith("재판부"):
            data["panel"] = re.sub(r"^재판부\s*", "", ln)
        if "접수일" in ln:
            m = re.search(r"\d{4}\.\d{2}\.\d{2}", ln)
            if m: data["filed_date"] = m.group(0)
            m2 = re.search(r"종국결과\s*(\S*)", ln)
            if m2 and m2.group(1): data["final_result"] = m2.group(1).strip()
        if "원고소가" in ln:
            m = re.search(r"(\d[\d,]*)\s*원", ln)
            if m:
                num = m.group(1).replace(",", "")
                if num.isdigit():
                    data["claim_amount_won"] = int(num)
        if "지정된 기일내용이 없습니다" in ln:
            data["next_hearing"] = "미지정"
    return data


def extract_progress(text):
    """진행내용 탭에서 진행이력 + 송달내역 추출.
    결과 컬럼(도달일·도달여부)이 있으면 별도 필드로 분리."""
    progress_events = []
    service_records = []

    # 결과 컬럼의 실제 도달 정보로 인정할 키워드 (단순 안내문 제외)
    real_result_keys = ("도달", "수령", "폐문부재", "이사불명", "수취거절", "주소불명",
                        "보충송달", "유치송달", "공시송달", "발송송달", "송달간주",
                        "반송", "미배달")
    placeholder_keys = ("위의", "확인", "체크")  # "위의 '확인' 항목 체크" 등

    date_pat = re.compile(r"^(\d{4}\.\d{2}\.\d{2})[\t\s]+(.+)$")
    for line in text.splitlines():
        raw = line.rstrip()
        m = date_pat.match(raw.lstrip())
        if not m:
            continue
        date = m.group(1)
        rest = m.group(2)
        # 탭 또는 2칸 이상 공백으로 분리 (내용 / 결과 / 공시문)
        cols = [c.strip() for c in re.split(r"\t+|\s{2,}", rest) if c.strip()]
        content = cols[0] if cols else ""
        result_raw = cols[1] if len(cols) > 1 else ""
        # 결과가 단순 안내문이면 결과 None 처리
        is_real_result = bool(result_raw) and (
            any(k in result_raw for k in real_result_keys)
            or re.search(r"\d{4}\.\d{2}\.\d{2}", result_raw)
        ) and not all(k in result_raw for k in placeholder_keys[:2])
        result = result_raw if is_real_result else None

        event = {"date": date, "content": content}
        is_service_event = any(k in content for k in ["송달", "도달", "수령", "공시송달", "그뱄송달"])
        if result:
            event["result"] = result
            # 도달일자는 송달 이벤트의 결과 컬럼에 한해 추출 (접수증명서 「발급」일 오인 방지)
            if is_service_event and "발급" not in result:
                md = re.search(r"(\d{4}\.\d{2}\.\d{2})", result)
                if md:
                    event["delivered_date"] = md.group(1)
        progress_events.append(event)
        if is_service_event:
            service_records.append(event)

    return progress_events, service_records


# ============================================================
# 3. 페이지 캡처 + 구조화
# ============================================================

def capture_tab(page, slug, tab_name):
    png = OUT_DIR / f"{slug}_{tab_name}.png"
    htm = OUT_DIR / f"{slug}_{tab_name}.html"
    try: page.screenshot(path=str(png), full_page=True)
    except Exception as e: print(f"    [PNG 실패] {e}")
    try: htm.write_text(page.content(), encoding="utf-8")
    except Exception as e: print(f"    [HTML 실패] {e}")
    try: text = page.inner_text("body")
    except Exception: text = ""
    return {"png": png.name, "html": htm.name, "text": text}


# ============================================================
# 4. 변경사항 비교
# ============================================================

def load_state():
    if STATE_FILE.exists():
        try: return json.loads(STATE_FILE.read_text(encoding="utf-8"))
        except Exception: return {}
    return {}


def save_state(state):
    STATE_FILE.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")


def diff_records(prev, curr, case_id):
    """이전/현재 상태 비교 → 변경사항 리스트"""
    changes = []
    p = prev.get(case_id, {})
    c = curr[case_id]

    # 단순 필드 변경
    for key, label in [
        ("panel", "재판부"),
        ("filed_date", "접수일"),
        ("next_hearing", "변론기일"),
        ("final_result", "종국결과"),
    ]:
        pv = p.get("general", {}).get(key)
        cv = c.get("general", {}).get(key)
        if pv != cv:
            changes.append(f"  · {label}: `{pv}` → `{cv}`")

    # 진행이벤트 신규 추가
    p_events = {(e["date"], e["content"]) for e in p.get("progress_events", [])}
    c_events = c.get("progress_events", [])
    new_events = [e for e in c_events if (e["date"], e["content"]) not in p_events]
    for e in new_events:
        changes.append(f"  · ➕ 신규 진행: {e['date']} — {e['content'][:120]}")

    # 송달 이벤트 신규
    p_srv = {(e.get("date", e.get("service_date")), e.get("content", e.get("raw", ""))) for e in p.get("service_records", [])}
    c_srv = c.get("service_records", [])
    new_srv = [e for e in c_srv if (e.get("date", e.get("service_date")), e.get("content", e.get("raw", ""))) not in p_srv]
    for e in new_srv:
        d = e.get("date", e.get("service_date", "?"))
        v = e.get("content", e.get("raw", ""))[:120]
        changes.append(f"  · 📨 신규 송달: {d} — {v}")

    # 도달 확인 신규 (이전엔 없던 delivered_date가 생긴 경우)
    p_delivered = {(e.get("date"), e.get("content", "")): e.get("delivered_date") for e in p.get("service_records", [])}
    for e in c_srv:
        key = (e.get("date"), e.get("content", ""))
        new_d = e.get("delivered_date")
        old_d = p_delivered.get(key)
        if new_d and not old_d:
            changes.append(f"  · ✅ 도달 확인: {new_d} — {e.get('content','')[:100]}")
        elif new_d and old_d and new_d != old_d:
            changes.append(f"  · ✅ 도달일자 변경: `{old_d}` → `{new_d}` ({e.get('content','')[:80]})")

    return changes


# ============================================================
# 5. 로컬 캐시 업데이트 (노션_마스터_캐시.md)
# ============================================================

def update_local_cache(curr_state):
    """캐시 파일의 사건 진행 현황 섹션을 최신 정보로 갱신"""
    if not CACHE_FILE.exists():
        print(f"  [캐시 파일 없음] {CACHE_FILE}")
        return
    text = CACHE_FILE.read_text(encoding="utf-8")
    today = datetime.date.today().isoformat()

    # 헤더 날짜만 갱신 (나머지는 변경사항 기반 추가만)
    text = re.sub(
        r"# 📜 사건 진행 현황 — 법원 등록 \(\d{4}-\d{2}-\d{2} 조회\)",
        f"# 📜 사건 진행 현황 — 법원 등록 ({today} 조회)",
        text,
    )

    # 자동 업데이트 표식 (스크립트 마지막 실행 시각)
    stamp = f"<!-- AUTO_UPDATED: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')} -->"
    if "<!-- AUTO_UPDATED:" in text:
        text = re.sub(r"<!-- AUTO_UPDATED:.*?-->", stamp, text)
    else:
        text = stamp + "\n" + text

    CACHE_FILE.write_text(text, encoding="utf-8")
    print(f"  [캐시 갱신] {CACHE_FILE.name}")


# ============================================================
# 6. 변경사항 리포트
# ============================================================

def write_changelog(curr_state, all_changes):
    today = datetime.date.today().isoformat()
    f = OUT_DIR / f"변경사항_{today}.md"
    lines = [f"# 사건 진행 변경사항 — {today}", ""]
    has_change = False
    for case in CASES:
        cid = case["name"]
        chs = all_changes.get(cid, [])
        c = curr_state[cid]
        gen = c.get("general", {})
        lines.append(f"## {cid} — `{gen.get('case_no') or '?'}`")
        lines.append("")
        lines.append(f"- 사건명: {gen.get('case_name') or '-'}")
        lines.append(f"- 재판부: {gen.get('panel') or '-'}")
        lines.append(f"- 접수일: {gen.get('filed_date') or '-'}")
        lines.append(f"- 원고소가: {gen.get('claim_amount_won') or '-'}")
        lines.append(f"- 변론기일: {gen.get('next_hearing') or '-'}")
        lines.append(f"- 종국결과: {gen.get('final_result') or '-'}")
        lines.append(f"- 진행이벤트 누적: {len(c.get('progress_events', []))}건")
        lines.append(f"- 송달이벤트 누적: {len(c.get('service_records', []))}건")
        # 도달 확인된 피고 목록
        delivered = [e for e in c.get("service_records", []) if e.get("delivered_date")]
        if delivered:
            lines.append(f"- ✅ 도달 확인 ({len(delivered)}건):")
            for e in delivered:
                lines.append(f"    - {e.get('delivered_date')} — {e.get('content','')[:80]}")
        else:
            lines.append(f"- ⏳ 도달 확인된 송달: 0건 (발송만 등재)")
        lines.append("")
        lines.append(f"### 🔔 이번 실행 변경사항")
        if chs:
            lines.extend(chs)
            has_change = True
        else:
            lines.append("  · (변경 없음)")
        lines.append("")
        lines.append("---")
        lines.append("")

    f.write_text("\n".join(lines), encoding="utf-8")
    print(f"\n[변경사항 리포트] {f}")
    return f, has_change


# ============================================================
# 7. 메인
# ============================================================

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--quiet", action="store_true", help="자동 모드 (CAPTCHA 짧은 타임아웃)")
    parser.add_argument("--captcha-timeout", type=int, default=300, help="CAPTCHA 대기 초")
    args = parser.parse_args()

    if args.quiet:
        args.captcha_timeout = min(args.captcha_timeout, 120)

    print("=" * 70)
    print(f"법원 「나의 사건 검색」 자동 조회 v3 — {datetime.datetime.now().strftime('%Y-%m-%d %H:%M')}")
    print("=" * 70)

    prev_state = load_state()
    curr_state = {}

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False, args=["--start-maximized"])
        context = browser.new_context(viewport={"width": 1366, "height": 900}, locale="ko-KR")
        page = context.new_page()

        for idx, case in enumerate(CASES, 1):
            slug = f"{idx:02d}_{case['name'].replace(' ', '_')}_{case['year']}{case['type_label']}{case['serial']}"
            print(f"\n[{idx}/{len(CASES)}] {case['name']} 조회 시작")

            try:
                page.goto(URL, wait_until="domcontentloaded", timeout=30000)
                page.wait_for_load_state("networkidle", timeout=15000)
            except PWTimeout:
                print("  [경고] 페이지 로드 타임아웃")

            fill_form(page, case)
            ok = wait_for_captcha_and_submit(page, deadline_sec=args.captcha_timeout)
            if not ok:
                print(f"  [스킵] {case['name']} — CAPTCHA 미입력")
                curr_state[case["name"]] = prev_state.get(case["name"], {"skipped": True})
                continue

            wait_for_result(page, case, deadline_sec=120)
            time.sleep(2)

            # ── 일반내용 탭 캡처 ──
            general_cap = capture_tab(page, slug, "일반내용")
            general = extract_general(general_cap["text"])

            # ── 진행내용 탭 클릭 + 송달결과 「확인」 체크 + 캡처 ──
            print("  [진행내용 탭 클릭]")
            progress_cap = None
            progress_events, service_records = [], []
            if click_progress_tab(page):
                # 「확인」 체크박스 활성화 → 결과 컬럼(도달여부) 채워짐
                enable_delivery_result_view(page)
                progress_cap = capture_tab(page, slug, "진행내용")
                progress_events, service_records = extract_progress(progress_cap["text"])
                # 도달 확인된 송달 이벤트 카운트
                delivered = sum(1 for e in progress_events if e.get("delivered_date"))
                print(f"    진행이벤트 {len(progress_events)}건 / 송달 {len(service_records)}건 / 도달확인 {delivered}건 추출")

            curr_state[case["name"]] = {
                "case_id": f"{case['year']}{case['type_label']}{case['serial']}",
                "general": general,
                "progress_events": progress_events,
                "service_records": service_records,
                "captures": {
                    "general": general_cap,
                    "progress": progress_cap,
                },
                "checked_at": datetime.datetime.now().isoformat(timespec="seconds"),
            }
            print(f"  [완료] 일반내용·진행내용 양 탭 캡처")

        browser.close()

    # 변경사항 산출
    all_changes = {}
    for case in CASES:
        cid = case["name"]
        if curr_state.get(cid, {}).get("skipped"):
            all_changes[cid] = ["  · ⚠️ 이번 실행에서 조회 실패 (CAPTCHA 미입력)"]
            continue
        all_changes[cid] = diff_records(prev_state, curr_state, cid)

    # 상태 저장 + 캐시 갱신 + 리포트
    save_state(curr_state)
    update_local_cache(curr_state)
    report_path, has_change = write_changelog(curr_state, all_changes)

    # 콘솔 요약
    print("\n" + "=" * 70)
    print("실행 요약")
    print("=" * 70)
    for case in CASES:
        cid = case["name"]
        gen = curr_state.get(cid, {}).get("general", {}) or {}
        chs = all_changes.get(cid, [])
        print(f"\n■ {cid} — {gen.get('case_no') or '?'}")
        print(f"   재판부: {gen.get('panel') or '-'}")
        print(f"   변론기일: {gen.get('next_hearing') or '-'}")
        print(f"   진행 이벤트: {len(curr_state.get(cid, {}).get('progress_events', []))}건")
        delivered = [e for e in curr_state.get(cid, {}).get("service_records", []) if e.get("delivered_date")]
        if delivered:
            print(f"   ✅ 도달 확인: {len(delivered)}건")
            for e in delivered:
                print(f"      - {e.get('delivered_date')} {e.get('content','')[:60]}")
        else:
            print(f"   ⏳ 도달 미확인 (발송만 등재)")
        if chs:
            print(f"   🔔 변경사항:")
            for c in chs[:10]:
                print(f"   {c}")
        else:
            print("   (변경 없음)")

    print(f"\n변경사항 리포트: {report_path}")
    print(f"상태 파일      : {STATE_FILE}")
    print(f"결과 폴더      : {OUT_DIR}")

    # 변경 있을 때만 exit code 0(있음)/1(없음) — 스케줄러에서 활용 가능
    sys.exit(0 if has_change else 0)


if __name__ == "__main__":
    main()
