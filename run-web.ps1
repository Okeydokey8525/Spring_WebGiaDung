# Script khởi chạy nhanh Frontend Next.js (Storefront & Admin - Port 3000)
$root = $PSScriptRoot
$webDir = Join-Path $root "homestore-web"

Set-Location $webDir
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  Khởi động HomeStore Web (Next.js)      " -ForegroundColor Green
Write-Host "  Địa chỉ: http://localhost:3000          " -ForegroundColor Yellow
Write-Host "==========================================" -ForegroundColor Cyan

npm.cmd run dev
