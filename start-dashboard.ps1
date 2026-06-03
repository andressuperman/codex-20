$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Prefix = "http://127.0.0.1:8765/"
$Listener = [System.Net.HttpListener]::new()
$Listener.Prefixes.Add($Prefix)

$Mime = @{
  ".html" = "text/html; charset=utf-8"
  ".css" = "text/css; charset=utf-8"
  ".js" = "text/javascript; charset=utf-8"
  ".mjs" = "text/javascript; charset=utf-8"
  ".md" = "text/markdown; charset=utf-8"
  ".png" = "image/png"
}

function Send-Text($Response, [int]$StatusCode, [string]$Text) {
  $Bytes = [Text.Encoding]::UTF8.GetBytes($Text)
  $Response.StatusCode = $StatusCode
  $Response.ContentType = "text/plain; charset=utf-8"
  $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
  $Response.Close()
}

try {
  $Listener.Start()
  Write-Host "Trading dashboard: $($Prefix)index.html"
  Write-Host "Deja esta ventana abierta mientras uses el dashboard."

  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $RequestPath = [Uri]::UnescapeDataString($Context.Request.Url.AbsolutePath)
    if ($RequestPath -eq "/") { $RequestPath = "/index.html" }

    $Relative = $RequestPath.TrimStart("/")
    $FilePath = [IO.Path]::GetFullPath((Join-Path $Root $Relative))

    if (-not $FilePath.StartsWith($Root, [StringComparison]::OrdinalIgnoreCase)) {
      Send-Text $Context.Response 403 "Forbidden"
      continue
    }

    if (-not (Test-Path -LiteralPath $FilePath -PathType Leaf)) {
      Send-Text $Context.Response 404 "Not found"
      continue
    }

    $Bytes = [IO.File]::ReadAllBytes($FilePath)
    $Extension = [IO.Path]::GetExtension($FilePath).ToLowerInvariant()
    $Context.Response.StatusCode = 200
    $Context.Response.Headers["Cache-Control"] = "no-store"
    $Context.Response.ContentType = if ($Mime.ContainsKey($Extension)) { $Mime[$Extension] } else { "application/octet-stream" }
    $Context.Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    $Context.Response.Close()
  }
}
finally {
  if ($Listener.IsListening) {
    $Listener.Stop()
  }
}
