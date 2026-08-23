# Script chạy nhanh backend Spring Boot kèm tự động nạp biến môi trường từ infrastructure/.env
$envFile = Join-Path $PSScriptRoot "..\infrastructure\.env"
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

& "$PSScriptRoot\mvnw.cmd" spring-boot:run
