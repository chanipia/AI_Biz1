# -*- coding: utf-8 -*-
"""
디오페라 서초 (2026가단47511) 단독 조회
피고3 코우드 송달 도달 여부 확인용
"""
import sys
import io
import re
import time
import datetime
from pathlib import Path

if sys.platform.startswith("win"):
    try:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
        sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8")
    except Exception:
        pass

from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

URL = "https://ssgo.scourt.go.kr/ssgo/index.on?cortId=www"

CASE = {
    "name": "디오페라 서초",
    "court_label": "서울중앙지방법원",
    "year": "2026",
    "type_label": "가단",
    "serial": "47511",
    "party_name": "김영찬",
}

SEL = {
    "court":   "#mf_ssgoTopMainTab_contents_content1_body_sbx_cortCd",
    "year":    "#mf_ssgoTopMainTab_contents_content1_body_sbx_csYr",
    "type":    "#mf_ssgoTopMainTab_contents_content1_body_sbx_csDvsCd",
    "serial":  "#mf_ssgoTopMainTab_contents_content1_body_ibx_csSerial",
    "party":   "#mf_ssgoTopMainTab_contents_content1_body_ibx_btprNm",
    "captcha": "#mf_ssgoTopMainTab_contents_content1_body_ibx_answer",
    "search":  "#mf_ssgoTopMainTab_contents_content1_body_btn_srchCs",
    "tab_progress": "#mf_ssgoTopMainTab_contents_content1_body_wfSsgoDetail_ssgoCsDetailTab_tab_ssgoTab2_tabHTML",
    "chk_dlvr_label": "label[for='mf_ssgoTopMainTab_contents_content1_body_wfSsgoDetail_ssgoCsDetailTab_contents_ssgoTab2_body_cbx_dlvrView_input_0']",
    "chk_dlvr_input": "#mf_ssgoTopMainTab_contents_content1_body_wfSsgoDetail_ssgoCsDetailTab_contents_ssgoTab2_body_cbx_dlvrView_input_0",
}

OUT_DIR = Path(r"C:\클로드\Officetel\사건조회_결과")
OUT_DIR.mkdir(exist_ok=True)

RESULT_KEYWORDS = ["심급내용", "사건진행내용", "송달", "최근기일", "원고 ", "피고 ", "당사자내용"]


def fill_form(page):
    print(f"  [자동입력] 서울중앙지법 / 2026가단47511 / 김영찬")
    page.wait_for_selector(SEL["court"], timeout=15000)
    page.select_option(SEL["court"], label=CASE["court_label"])
    try: page.select_option(SEL["year"], value=CASE["year"])
    except Exception: page.select_option(SEL["year"], label=CASE["year"])
    page.select_option(SEL["type"], label=CASE["type_label"])
    page.fill(SEL["serial"], CASE["serial"])
    page.fill(SEL["party"], CASE["party_name"])
    page.focus(SEL["captcha"])


def wait_captcha_and_submit(page, timeout_sec=300):
    print(f"\n  >>> 브라우저에서 CAPTCHA 6자리 입력하세요 (최대 {timeout_sec}초)")
    deadline = time.time() + timeout_sec
    while time.time() < deadline:
        try:
            val = page.input_value(SEL["captcha"]).strip()
        except Exception:
            val = ""
        if len(val) >= 6:
            time.sleep(0.5)
            page.click(SEL["search"])
            print("  [자동 검색 클릭 완료]")
            return True
        time.sleep(0.5)
    print("  [타임아웃] CAPTCHA 미입력")
    return False


def wait_result(page):
    deadline = time.time() + 120
    while time.time() < deadline:
        try:
            txt = page.inner_text("body")
            if "47511" in txt and any(k in txt for k in RESULT_KEYWORDS):
                return True
        except Exception:
            pass
        time.sleep(1.5)
    return False


def extract_service_records(text):
    """진행내용에서 송달 이벤트 추출"""
    records = []
    real_result_keys = ("도달", "수령", "폐문부재", "이사불명", "수취거절", "주소불명",
                        "보충송달", "유치송달", "공시송달", "발송송달", "반송", "미배달")
    date_pat = re.compile(r"^(\d{4}\.\d{2}\.\d{2})[\t\s]+(.+)$")
    for line in text.splitlines():
        m = date_pat.match(line.strip())
        if not m:
            continue
        date = m.group(1)
        cols = [c.strip() for c in re.split(r"\t+|\s{2,}", m.group(2)) if c.strip()]
        content = cols[0] if cols else ""
        result_raw = cols[1] if len(cols) > 1 else ""
        is_real = bool(result_raw) and (
            any(k in result_raw for k in real_result_keys)
            or re.search(r"\d{4}\.\d{2}\.\d{2}", result_raw)
        )
        if any(k in content for k in ["송달", "도달", "수령", "특별송달", "공시송달"]):
            rec = {"date": date, "content": content}
            if is_real:
                rec["result"] = result_raw
                md = re.search(r"(\d{4}\.\d{2}\.\d{2})", result_raw)
                if md:
                    rec["delivered_date"] = md.group(1)
            records.append(rec)
    return records


def main():
    print("=" * 60)
    print(f"디오페라 서초 법원 송달 조회 — {datetime.datetime.now().strftime('%Y-%m-%d %H:%M')}")
    print(f"사건번호: 2026가단47511  /  확인 대상: 피고3 코우드")
    print("=" * 60)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False, args=["--start-maximized"])
        ctx = browser.new_context(viewport={"width": 1366, "height": 900}, locale="ko-KR")
        page = ctx.new_page()

        print("\n[1/4] 법원 사건검색 접속 중...")
        page.goto(URL, wait_until="domcontentloaded", timeout=30000)
        try:
            page.wait_for_load_state("networkidle", timeout=15000)
        except Exception:
            pass

        fill_form(page)

        ok = wait_captcha_and_submit(page, timeout_sec=300)
        if not ok:
            print("  CAPTCHA 미입력으로 종료.")
            browser.close()
            return

        print("\n[2/4] 결과 로딩 대기...")
        if not wait_result(page):
            print("  결과 페이지 감지 실패 — 스크린샷 저장")
            page.screenshot(path=str(OUT_DIR / "debug_no_result.png"), full_page=True)
            browser.close()
            return

        time.sleep(2)

        # 일반내용 스크린샷
        ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        page.screenshot(path=str(OUT_DIR / f"diopera_일반내용_{ts}.png"), full_page=True)
        print("[3/4] 일반내용 캡처 완료")

        # 진행내용 탭 클릭
        print("[4/4] 진행내용 탭 → 송달결과 확인...")
        try:
            page.wait_for_selector(SEL["tab_progress"], timeout=10000)
            page.click(SEL["tab_progress"])
            time.sleep(2.5)
        except Exception as e:
            print(f"  [진행내용 탭 실패] {e}")

        # 송달결과 확인 체크박스
        try:
            page.wait_for_selector(SEL["chk_dlvr_label"], timeout=5000)
            already = page.is_checked(SEL["chk_dlvr_input"])
            if not already:
                page.click(SEL["chk_dlvr_label"])
                time.sleep(3.5)
                try: page.wait_for_load_state("networkidle", timeout=8000)
                except Exception: pass
            print("  [송달결과 확인] 체크 완료")
        except Exception as e:
            print(f"  [체크박스 실패] {e}")

        # 진행내용 캡처
        page.screenshot(path=str(OUT_DIR / f"diopera_진행내용_{ts}.png"), full_page=True)
        body_text = page.inner_text("body")

        browser.close()

    # 분석
    records = extract_service_records(body_text)

    print("\n" + "=" * 60)
    print("  송달 이벤트 전체 목록")
    print("=" * 60)
    for r in records:
        delivered = r.get("delivered_date", "")
        result   = r.get("result", "미확인")
        icon = "✅" if delivered else "⏳"
        print(f"  {icon} {r['date']} | {r['content'][:60]}")
        if result != "미확인":
            print(f"         결과: {result}")

    print("\n" + "=" * 60)
    print("  피고별 도달 현황")
    print("=" * 60)

    # 코우드 관련 레코드 필터
    kouds = [r for r in records if "코우드" in r.get("content", "")]
    others = [r for r in records if "코우드" not in r.get("content", "")]

    if kouds:
        for r in kouds:
            d = r.get("delivered_date")
            print(f"\n  [피고3 코우드]")
            print(f"    발송일: {r['date']}")
            print(f"    내용: {r['content']}")
            if d:
                print(f"    도달일: {d}  ✅ 도달 확인")
            else:
                print(f"    도달일: 미확인  ⏳ 아직 반영 안 됨")
                if r.get("result"):
                    print(f"    결과값: {r['result']}")
    else:
        # 코우드가 별도 이름으로 없을 수 있음 — 전체 출력
        print("\n  ⚠️  '코우드' 키워드 레코드 없음 — 전체 송달 내역 확인 필요")
        print("  (법원 시스템에 피고 이름이 다르게 표시될 수 있음)")
        for r in records:
            print(f"    {r['date']} | {r['content'][:80]}")

    print(f"\n  스크린샷: {OUT_DIR}")
    print("=" * 60)

    # 전체 텍스트 저장
    (OUT_DIR / f"diopera_진행내용_텍스트_{ts}.txt").write_text(body_text, encoding="utf-8")
    print(f"  전체 텍스트 저장: diopera_진행내용_텍스트_{ts}.txt")


if __name__ == "__main__":
    main()
