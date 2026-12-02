@echo off
REM Code Quality Verification Script for Windows - Backend Analitico

echo ========================================
echo CODE QUALITY VERIFICATION
echo Backend Analitico
echo ========================================
echo.

cd /d "%~dp0\.."

python scripts\quality_runner.py

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo SUCCESS! All quality checks passed.
    echo ========================================
    exit /b 0
) else (
    echo.
    echo ========================================
    echo WARNING! Some checks failed.
    echo ========================================
    exit /b 1
)
