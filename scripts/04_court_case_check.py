"""
법원 사건 진행 상황 자동 조회 안내 스크립트

목적:
- 두 사건 (2026가단47517·47511) 진행 상황 정기 점검
- 송달 진행·답변서 도착·변론기일 지정 모니터링

주의:
- 나의사건검색은 CAPTCHA 보안 문자 입력 필요
- 완전 자동화 어려움 → 페이지 열어두고 수동 입력 후 자동 캡처

활용:
- 페이지 열어주는 도우미 역할
- 캡처 자동화로 결과 보존
"""

import asyncio
import json
from datetime import datetime
from pathlib import Path
from playwright.async_api import async_playwright

import config


async def open_court_case_search():
    """법원 사건 검색 페이지 열고 자동 캡처 대기"""

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

    results = {
        "실행시각": timestamp,
        "안내사항": [],
    }

    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=False,  # CAPTCHA 입력 필요하므로 헤드리스 X
            slow_mo=config.BROWSER_CONFIG["slow_mo"],
        )

        context = await browser.new_context(
            viewport=config.BROWSER_CONFIG["viewport"],
            user_agent=config.BROWSER_CONFIG["user_agent"],
            locale=config.BROWSER_CONFIG["locale"],
            timezone_id=config.BROWSER_CONFIG["timezone"],
        )

        # ========== 1) 힐스테이트 사건 ==========
        print("\n[1/2] 힐스테이트 사건 (2026가단47517) 조회")

        page1 = await context.new_page()
        await page1.goto(
            "https://safind.scourt.go.kr/sf/mysafind/MySafindServlet",
            wait_until="domcontentloaded",
            timeout=30000,
        )
        await asyncio.sleep(2)

        print("\n👤 사용자 입력 필요:")
        print("  - 법원: 서울중앙지방법원")
        print("  - 사건번호: 2026 / 가단 / 47517")
        print("  - 당사자: 김영찬")
        print("  - 보안문자 입력")
        print("  - 검색 버튼 클릭")
        print("\n[입력 완료 후 Enter 키를 누르면 자동 캡처합니다]")

        try:
            input("  대기 중... ")
        except KeyboardInterrupt:
            print("취소됨")
            await browser.close()
            return

        # 자동 캡처
        screenshot_path1 = (
            config.SCREENSHOTS_DIR / f"court_hillstate_{timestamp}.png"
        )
        await page1.screenshot(path=str(screenshot_path1), full_page=True)
        print(f"  ✅ 캡처: {screenshot_path1.name}")

        page_text1 = await page1.text_content("body") or ""
        results["안내사항"].append({
            "사건": "힐스테이트 (2026가단47517)",
            "스크린샷": str(screenshot_path1),
            "URL": page1.url,
            "주요_키워드_확인": {
                "송달": "송달" in page_text1,
                "답변서": "답변서" in page_text1,
                "변론기일": "변론기일" in page_text1,
            },
        })

        # ========== 2) 디오페라 사건 ==========
        print("\n[2/2] 디오페라 사건 (2026가단47511) 조회")

        page2 = await context.new_page()
        await page2.goto(
            "https://safind.scourt.go.kr/sf/mysafind/MySafindServlet",
            wait_until="domcontentloaded",
            timeout=30000,
        )
        await asyncio.sleep(2)

        print("\n👤 사용자 입력 필요:")
        print("  - 법원: 서울중앙지방법원")
        print("  - 사건번호: 2026 / 가단 / 47511")
        print("  - 당사자: 김영찬")
        print("  - 보안문자 입력")
        print("  - 검색 버튼 클릭")
        print("\n[입력 완료 후 Enter 키를 누르면 자동 캡처합니다]")

        try:
            input("  대기 중... ")
        except KeyboardInterrupt:
            print("취소됨")
            await browser.close()
            return

        screenshot_path2 = (
            config.SCREENSHOTS_DIR / f"court_diopera_{timestamp}.png"
        )
        await page2.screenshot(path=str(screenshot_path2), full_page=True)
        print(f"  ✅ 캡처: {screenshot_path2.name}")

        page_text2 = await page2.text_content("body") or ""
        results["안내사항"].append({
            "사건": "디오페라 (2026가단47511)",
            "스크린샷": str(screenshot_path2),
            "URL": page2.url,
            "주요_키워드_확인": {
                "송달": "송달" in page_text2,
                "답변서": "답변서" in page_text2,
                "변론기일": "변론기일" in page_text2,
            },
        })

        # 브라우저 5초 후 종료
        print("\n5초 후 브라우저 종료됩니다...")
        await asyncio.sleep(5)
        await browser.close()

    # 결과 저장
    output_path = config.OUTPUTS_DIR / f"court_case_check_{timestamp}.json"
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

    print(f"\n✅ 결과 저장: {output_path}")

    print("\n" + "=" * 60)
    print("📊 법원 사건 조회 완료")
    print("=" * 60)
    for item in results["안내사항"]:
        print(f"\n사건: {item['사건']}")
        print(f"  스크린샷: {Path(item['스크린샷']).name}")
        kw = item["주요_키워드_확인"]
        print(f"  송달: {'✅' if kw['송달'] else '❌'}")
        print(f"  답변서: {'✅' if kw['답변서'] else '❌'}")
        print(f"  변론기일: {'✅' if kw['변론기일'] else '❌'}")

    print("\n💡 변동 사항 발견 시 변호사께 즉시 공유")
    print("=" * 60)

    return results


if __name__ == "__main__":
    print("=" * 60)
    print("⚖️ 법원 사건 진행 조회")
    print(f"   실행 시각: {datetime.now()}")
    print("=" * 60)
    print("\n⚠️ CAPTCHA 입력 필요 (자동화 불가)")
    print("    브라우저 열린 후 직접 입력해주세요.\n")

    asyncio.run(open_court_case_search())
