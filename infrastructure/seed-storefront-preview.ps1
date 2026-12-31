# Dữ liệu xem thử trên máy. Chạy với PowerShell 7 khi SQL Server và API local đã chạy.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$api = 'http://localhost:18080/api/v1'
$pictureFolder = Join-Path $PSScriptRoot '../homestore-web/public/anh-banner'
$environment = @{}
Get-Content -LiteralPath (Join-Path $PSScriptRoot '.env') | ForEach-Object {
    if ($_ -match '^\s*(ADMIN_EMAIL|ADMIN_PASSWORD)\s*=(.*)$') {
        $environment[$Matches[1]] = $Matches[2].Trim()
    }
}
if (-not $environment.ADMIN_EMAIL -or -not $environment.ADMIN_PASSWORD) {
    throw 'Thiếu cấu hình tài khoản quản trị local.'
}

$backup = "/var/opt/mssql/HomeStoreDb-before-preview-$(Get-Date -Format yyyyMMdd-HHmmss).bak"
docker exec homestore-sqlserver sh -c 'export SQLCMDPASSWORD="$MSSQL_SA_PASSWORD"; exec /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -C -b -Q "$1"' homestore-backup "BACKUP DATABASE [HomeStoreDb] TO DISK=N'$backup' WITH COPY_ONLY, CHECKSUM; RESTORE VERIFYONLY FROM DISK=N'$backup' WITH CHECKSUM;"
if ($LASTEXITCODE -ne 0) { throw 'Chưa sao lưu được HomeStoreDb.' }

$csrf = Invoke-RestMethod "$api/auth/csrf" -SessionVariable shopSession
$null = Invoke-RestMethod "$api/auth/login" -Method Post -WebSession $shopSession -Headers @{ $csrf.headerName = $csrf.token } -ContentType 'application/json; charset=utf-8' -Body (@{ email = $environment.ADMIN_EMAIL; password = $environment.ADMIN_PASSWORD } | ConvertTo-Json)
$csrf = Invoke-RestMethod "$api/auth/csrf" -WebSession $shopSession
$headers = @{ $csrf.headerName = $csrf.token }

function Read-Shop([string] $Path) {
    Invoke-RestMethod "$api/$Path" -WebSession $shopSession
}
function Save-Shop([string] $Path, [string] $Method, [hashtable] $Fields) {
    Invoke-RestMethod "$api/$Path" -Method $Method -WebSession $shopSession -Headers $headers -ContentType 'application/json; charset=utf-8' -Body ($Fields | ConvertTo-Json -Depth 8)
}
function Add-Picture([string] $Name) {
    $file = Get-Item -LiteralPath (Join-Path $pictureFolder $Name)
    (Invoke-RestMethod "$api/admin/images" -Method Post -WebSession $shopSession -Headers $headers -Form @{ file = $file }).url
}

try {
    $categories = Read-Shop 'admin/categories'
    $banners = Read-Shop 'admin/banners'
    $today = (Get-Date).ToString('yyyy-MM-dd')
    $bannerData = @(
        @{ title = 'Tết trong căn nhà mình'; file = 'tet-tram-ank.jpg'; place = 'MAIN'; category = 'trang-tri-do-tet' }
        @{ title = 'Chăn ấm cho ngày lạnh'; file = 'phong-ngu-chan-ga-may-tinh.jpg'; place = 'MAIN'; category = 'chan-tat-trai-san' }
        @{ title = 'Căn bếp mỗi ngày'; file = 'bep-chao-trung-may-tinh.jpg'; place = 'MAIN'; category = 'nau-nuong' }
        @{ title = 'Khăn bông cho phòng tắm'; file = 'khan-bong-tram-ank.jpg'; place = 'SIDE'; category = 'tam-giat-phoi' }
        @{ title = 'Ấm trà cuối ngày'; file = 'am-tra-tram-ank.jpg'; place = 'SIDE'; category = 'nau-nuong' }
    )
    # Thêm theo thứ tự đảo ngược để banner đầu danh sách có ID mới nhất.
    [array]::Reverse($bannerData)
    foreach ($sample in $bannerData) {
        if ($banners.title -contains $sample.title) { continue }
        $category = $categories.Where({ $_.slug -eq $sample.category }, 'First')
        $image = Add-Picture $sample.file
        $null = Save-Shop 'admin/banners' 'Post' @{
            title = $sample.title; wideImageUrl = $image; phoneImageUrl = $image
            place = $sample.place; startsOn = $today; categoryId = $category.id
        }
        Write-Output "Banner $($sample.title)"
    }
    $endOfPreview = (Get-Date).AddDays(-1).ToString('yyyy-MM-dd')
    foreach ($previous in $banners) {
        if ($previous.title -notin @('Chăn ga cho ngày lạnh', 'Dọn nhà đón Tết', 'Bánh kẹo ngày Tết') -or $previous.status -ne 'SHOWING') { continue }
        $null = Save-Shop "admin/banners/$($previous.id)" 'Put' @{
            title = $previous.title; wideImageUrl = $previous.wideImageUrl; phoneImageUrl = $previous.phoneImageUrl
            categoryId = $previous.categoryId; productId = $previous.productId; opensDiscounts = $previous.opensDiscounts
            place = $previous.place; startsOn = $previous.startsOn; endsOn = $endOfPreview
        }
        Write-Output "Đã cho banner mẫu cũ hết lịch $($previous.title)"
    }
    $toolsCategory = $categories.Where({ $_.slug -eq 'dung-cu-do-lat-vat' }, 'First') | Select-Object -First 1
    if ($toolsCategory -and -not $toolsCategory.bannerUrl) {
        $image = Add-Picture 'dung-cu-lat-vat.jpg'
        $null = Save-Shop "admin/categories/$($toolsCategory.id)/pictures" 'Put' @{
            imageUrl = $toolsCategory.imageUrl; bannerUrl = $image; bannerPhoneUrl = $image
        }
        Write-Output 'Banner nhóm Dụng cụ, đồ lặt vặt'
    }

    $samples = @(
        @{ slug = 'am-dun-nuoc-trang-men'; file = 'am-men-mau.jpg' }
        @{ slug = 'thot-go-nghien-tron-canh'; file = 'thot-go-mau.jpg' }
    )
    foreach ($sample in $samples) {
        $product = Read-Shop "products/$($sample.slug)"
        if ($product.media.Count -gt 0) { continue }
        $image = Add-Picture $sample.file
        $null = Save-Shop "admin/products/$($product.id)/media" 'Post' @{
            url = $image; altText = "Ảnh minh họa $($product.name)"; mediaType = 'IMAGE'; isPrimary = $true; sortOrder = 0
        }
        Write-Output "Ảnh món mẫu $($product.name)"
    }

    $articles = @(
        @{
            title = 'Giặt chăn nỉ cho khỏi xù lông'; cover = 'phong-ngu-chan-ga-may-tinh.jpg'
            detail = 'khan-bong-tram-ank.jpg'; caption = 'Đợi đồ vải khô hẳn trước khi gấp cất.'
            tags = @('chăn', 'giặt giũ')
            body = @'
Chăn nỉ dùng thường xuyên dễ bám bụi và ma sát ở những chỗ hay gấp. Trước khi giặt, xem nhãn của chăn để biết nhiệt độ nước và cách sấy phù hợp.

## Giặt riêng và chọn chế độ nhẹ

Giũ bụi và lấy đồ nhỏ vướng trên chăn trước khi giặt. Nếu nhãn cho giặt máy, chọn chế độ nhẹ và nhiệt độ theo nhãn. Để riêng chăn nỉ khỏi khăn thô hoặc đồ có khóa kéo.

## Phơi chăn ở nơi thoáng

Đỡ chăn bằng hai thanh phơi hoặc trải ngang trên giàn để trọng lượng phân đều. Đợi chăn khô cả ở nếp gấp rồi mới cất. Sấy theo đúng mức nhiệt ghi trên nhãn nếu cần.

## Cất chăn khi đã khô hẳn

Gấp nhẹ và để trong ngăn khô ráo. Nếu thấy mùi ẩm, đem chăn ra hong trước khi gấp lại.
'@
        }
        @{
            title = 'Dọn bếp gọn hơn với rổ và hộp nhựa'; cover = 'ro-hop-cat-do-may-tinh.jpg'
            detail = 'dung-cu-lat-vat.jpg'; caption = 'Gom đồ dùng nhỏ theo từng việc để dễ lấy.'
            tags = @('cất đựng', 'bếp gọn')
            body = @'
Một ngăn tủ dễ dùng khi mọi thứ có chỗ rõ ràng và lấy ra không phải dỡ cả chồng. Hãy bắt đầu ở ngăn hay mở nhất thay vì dọn cả căn bếp cùng lúc.

## Chia theo việc làm trong bếp

Để rổ sơ chế gần chỗ rửa, hộp đựng để cùng nắp, còn khăn lau sạch có một ngăn riêng. Những món hay dùng đặt phía trước và gần tầm tay.

## Đo kệ trước khi chọn hộp

Đo chiều sâu và chiều cao của kệ, nhớ chừa khoảng trống để nhấc hộp. Với hộp dùng cho thực phẩm, chọn sản phẩm có hướng dẫn phù hợp với nhiệt độ và mục đích sử dụng.

## Dành một khoảng cho đồ dùng mỗi ngày

Giữ trống một phần mặt bếp đủ để đặt thớt và rổ đang dùng. Cuối ngày, rửa và để hộp ráo trước khi xếp vào tủ.
'@
        }
        @{
            title = 'Rửa chảo chống dính sao cho lâu tróc'; cover = 'bep-chao-trung-may-tinh.jpg'
            detail = 'thot-rau-tuoi-may-tinh.jpg'; caption = 'Dọn riêng dụng cụ cứng và có cạnh sắc trước khi cất chảo.'
            tags = @('chảo', 'nấu nướng')
            body = @'
Chảo chống dính cần được vệ sinh theo hướng dẫn của hãng. Với chảo dùng hằng ngày, một miếng rửa mềm và thói quen đợi chảo nguội sẽ giúp việc rửa nhẹ nhàng hơn.

## Đợi chảo nguội rồi mới rửa

Bắc chảo khỏi bếp và để nguội. Dùng nước ấm vừa phải và dung dịch rửa chén nhẹ. Với phần bám thức ăn, ngâm ngắn để làm mềm trước khi chà.

## Dùng dụng cụ mềm khi nấu và rửa

Ưu tiên dụng cụ gỗ hoặc silicone nếu phù hợp với hướng dẫn của chảo. Tránh miếng cọ kim loại và tránh xếp chảo trực tiếp dưới những món có cạnh sắc.

## Lau khô trước khi cất

Rửa sạch phần tay cầm và đáy chảo, rồi lau khô. Nếu cần xếp chồng, lót một tấm mềm sạch giữa hai món để hạn chế cọ xát.
'@
        }
    )
    $current = (Read-Shop 'admin/articles').items
    foreach ($article in $articles) {
        $existing = $current.Where({ $_.title -eq $article.title }, 'First') | Select-Object -First 1
        $articleText = $article.body.Replace("`r`n", "`n").Trim()
        $knownPreview = $existing -and $existing.body.Replace("`r`n", "`n").Trim() -eq $articleText
        if ($existing -and -not $knownPreview -and $existing.body -notmatch 'Bài mẫu để xem giao diện') { continue }
        $image = if ($existing.coverImageUrl) { $existing.coverImageUrl } else { Add-Picture $article.cover }
        $detail = Add-Picture $article.detail
        $lastHeading = $articleText.LastIndexOf('## ', [StringComparison]::Ordinal)
        $body = $articleText.Insert($lastHeading, "![$($article.caption)]($detail)`n`n")
        $fields = @{
            title = $article.title; body = $body; topic = 'TIPS'
            coverImageUrl = $image; tags = $article.tags; publishedOn = $today
        }
        if ($existing) {
            $null = Save-Shop "admin/articles/$($existing.id)" 'Put' $fields
        } else {
            $null = Save-Shop 'admin/articles' 'Post' $fields
        }
        Write-Output "Bài mẫu $($article.title)"
    }
} finally {
    $null = Invoke-RestMethod "$api/auth/logout" -Method Post -WebSession $shopSession -Headers $headers
}
