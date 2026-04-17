@echo off
chcp 65001 >nul 2>&1
title AI Corp - AI 가상 회사

echo.
echo  ╔═══════════════════════════════════════╗
echo  ║         🏢 AI Corp 시작 중...          ║
echo  ╚═══════════════════════════════════════╝
echo.

:: Python 찾기
where python >nul 2>&1
if %errorlevel%==0 (
    set PYTHON=python
    goto :found
)

where python3 >nul 2>&1
if %errorlevel%==0 (
    set PYTHON=python3
    goto :found
)

where py >nul 2>&1
if %errorlevel%==0 (
    set PYTHON=py
    goto :found
)

:: Python 못 찾음
echo  [오류] Python이 설치되어 있지 않습니다.
echo.
echo  Python 설치 방법:
echo    1. https://www.python.org/downloads/ 접속
echo    2. "Download Python" 버튼 클릭
echo    3. 설치 시 "Add Python to PATH" 체크 필수!
echo    4. 설치 완료 후 이 파일을 다시 실행하세요.
echo.
pause
exit /b 1

:found
echo  [OK] Python 발견: %PYTHON%

:: Python 버전 확인
%PYTHON% --version 2>&1
echo.

:: 서버 시작 (포트 3000)
echo  [시작] 서버를 시작합니다...
echo  [안내] 브라우저가 자동으로 열립니다.
echo  [안내] 종료하려면 이 창을 닫거나 Ctrl+C를 누르세요.
echo.

:: 2초 후 브라우저 열기 (백그라운드)
start /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"

:: 서버 실행
%PYTHON% server.py

:: 서버 종료 시
echo.
echo  서버가 종료되었습니다.
pause
