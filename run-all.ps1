# Script 1-Click: Tự động khởi động cả Backend (Port 18080) và Frontend (Port 3000)
$root = $PSScriptRoot

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  HOMESTORE E-COMMERCE - KHỞI ĐỘNG HỆ THỐNG      " -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Cyan

# 1. Mở Backend API trong cửa sổ PowerShell mới
Write-Host "[1/2] Đang mở Backend API (Spring Boot - Port 18080)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-Command", "Set-Location '$root'; .\run-api.ps1"

# 2. Khởi chạy Frontend Web ở cửa sổ hiện tại
Write-Host "[2/2] Đang khởi động Frontend Web (Next.js - Port 3000)..." -ForegroundColor Yellow
Set-Location "$root\homestore-web"
npm.cmd run dev
