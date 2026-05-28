#Requires -Version 5.0
<#
.SYNOPSIS
  법원 사건 자동 조회를 Windows 작업 스케줄러에 등록 (월·금 09:00)

.DESCRIPTION
  - 매주 월요일·금요일 09:00에 법원_조회_실행.bat 실행
  - 사용자 로그인 시에만 동작 (브라우저 표시 필요)
  - 작업명: "오피스텔_법원사건_자동조회"

.PARAMETER Action
  - register   : 작업 등록 (기본값)
  - unregister : 작업 제거
  - run        : 즉시 1회 실행 (테스트)
  - status     : 등록 상태 확인

.EXAMPLE
  .\자동조회_등록.ps1
  .\자동조회_등록.ps1 -Action status
  .\자동조회_등록.ps1 -Action run
  .\자동조회_등록.ps1 -Action unregister
#>

param(
    [ValidateSet("register", "unregister", "run", "status")]
    [string]$Action = "register"
)

$ErrorActionPreference = "Stop"

$TaskName = "오피스텔_법원사건_자동조회"
$ScriptDir = "C:\클로드\Officetel"
$BatPath = Join-Path $ScriptDir "법원_조회_실행.bat"

function Register-AutoCheck {
    Write-Host "▶ 작업 등록: $TaskName" -ForegroundColor Cyan
    Write-Host "  실행파일: $BatPath"
    Write-Host "  스케줄 : 매주 평일(월~금) 09:00"

    if (-not (Test-Path $BatPath)) {
        throw "BAT 파일을 찾을 수 없습니다: $BatPath"
    }

    # 기존 작업 제거 (중복 방지)
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue

    # Action: BAT 실행
    $action = New-ScheduledTaskAction `
        -Execute "cmd.exe" `
        -Argument "/c `"$BatPath`"" `
        -WorkingDirectory $ScriptDir

    # Trigger: 매주 평일(월~금) 09:00
    $trigger = New-ScheduledTaskTrigger `
        -Weekly `
        -DaysOfWeek Monday, Tuesday, Wednesday, Thursday, Friday `
        -At 9:00AM

    # Settings: 사용자 로그인 시에만, 누락 시 30분 내 재시도, 실행 1시간 제한
    $settings = New-ScheduledTaskSettingsSet `
        -AllowStartIfOnBatteries `
        -DontStopIfGoingOnBatteries `
        -StartWhenAvailable `
        -ExecutionTimeLimit (New-TimeSpan -Hours 1) `
        -MultipleInstances IgnoreNew

    # Principal: 현재 사용자, 로그인 시
    $principal = New-ScheduledTaskPrincipal `
        -UserId "$env:USERDOMAIN\$env:USERNAME" `
        -LogonType Interactive `
        -RunLevel Limited

    Register-ScheduledTask `
        -TaskName $TaskName `
        -Action $action `
        -Trigger $trigger `
        -Settings $settings `
        -Principal $principal `
        -Description "법원 「나의 사건 검색」 자동 조회 — 힐스테이트 삼성·디오페라 서초 분양계약 해제소송" | Out-Null

    Write-Host "✅ 등록 완료." -ForegroundColor Green
    Write-Host ""
    Show-Status
}

function Unregister-AutoCheck {
    Write-Host "▶ 작업 제거: $TaskName" -ForegroundColor Cyan
    $task = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
    if ($task) {
        Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
        Write-Host "✅ 제거 완료." -ForegroundColor Green
    } else {
        Write-Host "⚠️ 등록된 작업 없음." -ForegroundColor Yellow
    }
}

function Run-AutoCheckNow {
    Write-Host "▶ 즉시 실행: $TaskName" -ForegroundColor Cyan
    $task = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
    if (-not $task) {
        throw "작업이 등록되어 있지 않습니다. 먼저 register를 실행하세요."
    }
    Start-ScheduledTask -TaskName $TaskName
    Write-Host "✅ 작업 시작됨. 브라우저가 열리면 CAPTCHA를 입력하세요." -ForegroundColor Green
}

function Show-Status {
    Write-Host "▶ 작업 상태 조회: $TaskName" -ForegroundColor Cyan
    $task = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
    if (-not $task) {
        Write-Host "❌ 등록되지 않음." -ForegroundColor Red
        return
    }
    $info = Get-ScheduledTaskInfo -TaskName $TaskName
    Write-Host ""
    Write-Host "  상태       : $($task.State)"
    Write-Host "  마지막 실행: $($info.LastRunTime)"
    Write-Host "  마지막 결과: $($info.LastTaskResult) (0 = 성공)"
    Write-Host "  다음 실행  : $($info.NextRunTime)"
    Write-Host ""
    Write-Host "  트리거:"
    foreach ($t in $task.Triggers) {
        Write-Host "    · $($t.CimClass.CimClassName) @ $($t.StartBoundary) (요일: $($t.DaysOfWeek))"
    }
}

switch ($Action) {
    "register"   { Register-AutoCheck }
    "unregister" { Unregister-AutoCheck }
    "run"        { Run-AutoCheckNow }
    "status"     { Show-Status }
}
