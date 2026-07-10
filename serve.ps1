param(
    [int]$Port = 5510,
    [string]$Root = $PSScriptRoot
)

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serving $Root at http://localhost:$Port/"

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css"
    ".js"   = "application/javascript"
    ".json" = "application/json"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
}

while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response
    try {
        $response.KeepAlive = $false
        $response.SendChunked = $false

        $path = $request.Url.LocalPath
        if ($path -eq "/") { $path = "/index.html" }
        $filePath = Join-Path $Root $path.TrimStart("/")

        if (Test-Path -LiteralPath $filePath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($filePath)
            $contentType = $mimeTypes[$ext]
            if (-not $contentType) { $contentType = "application/octet-stream" }
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            Write-Host "GET $path -> $($bytes.Length) bytes ($contentType)"
            $response.ContentType = $contentType
            $response.StatusCode = 200
            $response.ContentLength64 = [int64]$bytes.Length
            $stream = $response.OutputStream
            $stream.Write($bytes, 0, $bytes.Length)
            $stream.Flush()
        } else {
            $notFoundBytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $path")
            $response.StatusCode = 404
            $response.ContentLength64 = [int64]$notFoundBytes.Length
            $response.OutputStream.Write($notFoundBytes, 0, $notFoundBytes.Length)
        }
    } catch {
        Write-Host "Request error: $_"
    } finally {
        $response.Close()
    }
}
