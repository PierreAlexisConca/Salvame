#!/bin/bash
set -e

echo "========================================"
echo "CODE QUALITY VERIFICATION"
echo "Backend Analitico"
echo "========================================"
echo ""

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( cd "$SCRIPT_DIR/.." && pwd )"

cd "$PROJECT_ROOT"

python scripts/quality_runner.py

if [ $? -eq 0 ]; then
    echo ""
    echo "========================================"
    echo "SUCCESS! All quality checks passed."
    echo "========================================"
    exit 0
else
    echo ""
    echo "========================================"
    echo "WARNING! Some checks failed."
    echo "========================================"
    exit 1
fi
