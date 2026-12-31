[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidateLength(3, 320)][string]$Email,
    [Parameter(Mandatory)][ValidatePattern('\A[A-Za-z0-9_-]{1,64}\z')][string]$CaseReference,
    [Parameter(Mandatory)][ValidatePattern('\A[A-Za-z0-9_-]{1,64}\z')][string]$VerifierReference,
    [Parameter(Mandatory)][ValidateSet('IN_PERSON', 'LIVE_VIDEO')][string]$Method
)

$ErrorActionPreference = 'Stop'
if ($Email -match '[\x00-\x1F\x7F]') { throw 'Email không hợp lệ.' }

Write-Host 'Chỉ cấp mã sau khi đối chiếu người yêu cầu với hồ sơ đã xác minh của cửa hàng.'
Write-Host 'Xác nhận đã thông báo qua kênh liên hệ từng xác minh trước sự cố.'
if ((Read-Host 'Nhập DA-XAC-MINH để tiếp tục') -cne 'DA-XAC-MINH') { throw 'Chưa cấp mã.' }

$safeEmail = $Email.Replace("'", "''")
$sql = @"
EXEC dbo.issue_staff_mfa_reset
    @email = N'$safeEmail',
    @case_ref = '$CaseReference',
    @verifier_ref = '$VerifierReference',
    @verification_method = '$($Method.ToUpperInvariant())';
GO
"@

# Use the trusted local SQL Server operator. Disable sqlcmd variable and command substitution.
$result = $sql | docker exec -i homestore-sqlserver bash -c 'export SQLCMDPASSWORD="$MSSQL_SA_PASSWORD"; exec /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -C -b -r 1 -x -X -h -1 -W -d HomeStoreDb'
if ($LASTEXITCODE -ne 0) { throw 'Không cấp được mã đặt lại.' }
$code = ($result | Where-Object { $_ -cmatch '\A[0-9A-F]{48}\z' })
if (@($code).Count -ne 1) { throw 'Không đọc được mã. Kiểm tra nhật ký trước khi cấp lại.' }

Write-Host 'Mã dùng một lần, hiệu lực 15 phút. Chỉ bàn giao cho chủ tài khoản đã xác minh.'
Write-Output $code
