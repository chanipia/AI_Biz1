# scripts/

본 디렉터리는 법원 사건조회 자동화 스크립트 모음입니다.

## 환경별 실행 가능 여부

| 스크립트 | 실행 환경 | 본 컨테이너 | 사용자 PC |
|---|---|---|---|
| `lawsuit_monitor.py` | Python 3.11+, 외부 의존성 없음 | ✅ 가능 | ✅ 가능 |
| `법원_사건조회.py` | Python + Playwright + 브라우저 GUI + 사용자 CAPTCHA 입력 | ❌ 외부망 차단 | ✅ Windows 권장 |
| `법원_조회_디오페라만.py` | 동일 (디오페라 단독 조회) | ❌ | ✅ |
| `04_court_case_check.py` | 동일 (양 사건 수동 입력형) | ❌ | ✅ |
| `법원_조회_실행.bat` | Windows | ❌ | ✅ Windows |
| `자동조회_등록.ps1` | Windows + PowerShell | ❌ | ✅ Windows |

## Drive 원본 위치 (chanipia@gmail.com)

| 파일 | Drive 파일 ID | 최종 수정 |
|---|---|---|
| `법원_사건조회.py` | `198g8E4Emxd9WAmzF_axizuWOdanKHGk5` | 2026-05-04 |
| `법원_조회_디오페라만.py` | `1G5v4xRe694EKirMAsL43I_pTwIl5fZiP` | 2026-05-08 |
| `04_court_case_check.py` | `1p0oNmEJbQgrreBv6k8DtObkJjVFB8TlD` | 2026-05-04 |
| `자동조회_등록.ps1` | `19qt7cMOjuh7wBIdLuX3ZNQKqeQEgIMMm` | 2026-04-29 |
| `법원_조회_실행.bat` | `1ZE0-b6OxlBNQYB3DpbIYg0IZ4Hj9yw14` | 2026-04-28 |

원본 동기 폴더: `Drive/오피스텔/` (Windows 로컬 경로 매핑: `C:\클로드\Officetel\`)

## 파일별 역할 (원본 v3.1 기준)

### `법원_사건조회.py` — 메인 자동조회 스크립트
- 양 사건(2026가단47517 / 2026가단47511) 일반내용+진행내용 탭 자동 캡처
- 「송달결과 확인」 체크박스 자동 클릭 → 도달일 자동 추출
- 누적 상태 → `사건조회_결과/사건상태.json` 저장
- 이전 실행 대비 변경분 → `변경사항_YYYY-MM-DD.md` 자동 생성
- 노션 마스터 캐시 헤더 자동 갱신
- 실행: `python 법원_사건조회.py`

### `법원_조회_디오페라만.py`
- 디오페라(2026가단47511) 단독 조회 — 피고3 ㈜코우드 도달 추적 전용

### `04_court_case_check.py`
- Async Playwright + 사용자 수동 입력 (가장 단순)

### `자동조회_등록.ps1`
- Windows Task Scheduler 등록/해제/즉시 실행/상태 조회
- 매주 평일(월~금) 09:00 자동 실행
- `Register-AutoCheck`, `Unregister-AutoCheck`, `Run-AutoCheckNow`, `Show-Status`

### `법원_조회_실행.bat`
- Task Scheduler가 호출하는 진입점
- 사용자에게 메시지 박스 표시 → CAPTCHA 입력 안내
- 실행 후 `변경사항_YYYY-MM-DD.md`를 메모장으로 자동 표시

## 본 환경에서 활용 방법

본 컨테이너는 외부망 차단으로 실시간 조회 불가. 대신:
1. 사용자 PC에서 위 스크립트 실행 → Drive에 결과 업로드
2. 본 시스템이 Drive MCP로 `사건상태.json` 가져와 시드로 활용
3. React 앱(`소송 모니터` 탭)이 morning-baseline diff로 변동 강조

본 컨테이너에서 직접 실행 가능한 시드 시뮬레이터: `python3 scripts/lawsuit_monitor.py`
