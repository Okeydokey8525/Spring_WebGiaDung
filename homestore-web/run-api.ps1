# Script chạy nhanh backend Spring Boot từ thư mục homestore-web
$root = Join-Path $PSScriptRoot ".."
$envFile = Join-Path $root "infrastructure\.env"
$apiDir = Join-Path $root "homestore-api"

if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if (-not [string]::IsNullOrWhiteSpace($line) -and -not $line.StartsWith('#')) {
            $idx = $line.IndexOf('=')
            if ($idx -gt 0) {
                $key = $line.Substring(0, $idx).Trim()
                $val = $line.Substring($idx + 1).Trim()
                [System.Environment]::SetEnvironmentVariable($key, $val, "Process")
            }
        }
    }
    Write-Host "Đã nạp biến môi trường từ $envFile" -ForegroundColor Cyan
}

Set-Location $apiDir
& ".\mvnw.cmd" spring-boot:run
