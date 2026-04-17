#!/bin/bash
# AI Corp — Mac/Linux 실행 스크립트
# 사용법: 더블클릭 또는 터미널에서 ./start.sh

echo ""
echo "  ╔═══════════════════════════════════════╗"
echo "  ║         🏢 AI Corp 시작 중...          ║"
echo "  ╚═══════════════════════════════════════╝"
echo ""

# 스크립트가 있는 디렉토리로 이동
cd "$(dirname "$0")"

# Python 찾기
PYTHON=""
if command -v python3 &>/dev/null; then
    PYTHON="python3"
elif command -v python &>/dev/null; then
    PYTHON="python"
fi

if [ -z "$PYTHON" ]; then
    echo "  [오류] Python이 설치되어 있지 않습니다."
    echo ""
    echo "  Python 설치 방법:"
    echo "    Mac:   brew install python3"
    echo "    Ubuntu: sudo apt install python3"
    echo "    또는 https://www.python.org/downloads/"
    echo ""
    read -p "  아무 키나 누르면 종료합니다..."
    exit 1
fi

echo "  [OK] Python 발견: $PYTHON ($($PYTHON --version 2>&1))"
echo ""

# 2초 후 브라우저 자동 열기 (백그라운드)
(
    sleep 2
    if command -v open &>/dev/null; then
        # macOS
        open "http://localhost:3000"
    elif command -v xdg-open &>/dev/null; then
        # Linux
        xdg-open "http://localhost:3000"
    else
        echo "  [안내] 브라우저에서 http://localhost:3000 을 열어주세요."
    fi
) &

echo "  [시작] 서버를 시작합니다..."
echo "  [안내] 브라우저가 자동으로 열립니다."
echo "  [안내] 종료하려면 Ctrl+C를 누르세요."
echo ""

# 서버 실행
$PYTHON server.py

echo ""
echo "  서버가 종료되었습니다."
