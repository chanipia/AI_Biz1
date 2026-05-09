@echo off
REM =================================================================
REM  법원 사건 자동 조회 런처 (Task Scheduler에서 호출)
REM  매주 월·금 09:00 실행 — CAPTCHA만 사용자가 입력
REM =================================================================
setlocal
set SCRIPT_DIR=%~dp0
set PYTHON_EXE=python.exe
set LOG_DIR=%SCRIPT_DIR%사건조회_결과\실행로그
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

REM 날짜·시간 기반 로그 파일명
for /f "tokens=2 delims==" %%a in ('wmic os get localdatetime /value ^| find "="') do set LDT=%%a
set LOG_FILE=%LOG_DIR%\실행_%LDT:~0,8%_%LDT:~8,6%.log

echo [%date% %time%] 자동 조회 시작 > "%LOG_FILE%"

REM 알림 — 사용자가 컴퓨터 앞에 있는지 확인
msg %username% /TIME:30 "법원 사건 자동 조회 시작 - 브라우저에서 CAPTCHA 6자리 2회 입력 필요" 2>nul

cd /d "%SCRIPT_DIR%"
"%PYTHON_EXE%" "법원_사건조회.py" --captcha-timeout 600 >> "%LOG_FILE%" 2>&1
set RC=%errorlevel%

echo [%date% %time%] 조회 종료 코드: %RC% >> "%LOG_FILE%"

REM ─────────────────────────────────────────────────────────────
REM 노션 마스터 페이지 자동 푸시 (NOTION_TOKEN 설정 시에만 동작)
REM ─────────────────────────────────────────────────────────────
if defined NOTION_TOKEN (
    echo [%date% %time%] 노션 자동 푸시 시작 >> "%LOG_FILE%"
    "%PYTHON_EXE%" "%SCRIPT_DIR%노션_업데이트.py" >> "%LOG_FILE%" 2>&1
    set NOTION_RC=%errorlevel%
    echo [%date% %time%] 노션 푸시 종료 코드: %NOTION_RC% >> "%LOG_FILE%"
) else (
    echo [%date% %time%] NOTION_TOKEN 미설정 - 노션 푸시 건너뜀 >> "%LOG_FILE%"
)

REM 변경사항 리포트가 새로 생성됐으면 메모장으로 자동 표시
for /f "tokens=1-3 delims=-" %%a in ("%date:~0,10%") do set TODAY=%%a-%%b-%%c
set REPORT=%SCRIPT_DIR%사건조회_결과\변경사항_%TODAY%.md
if exist "%REPORT%" (
    start "" notepad.exe "%REPORT%"
)

endlocal
exit /b %RC%
