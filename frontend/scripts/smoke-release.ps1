param(
  [Parameter(Mandatory = $true)]
  [uri] $FrontendUrl,

  [Parameter(Mandatory = $true)]
  [uri] $ApiBaseUrl
)

$ErrorActionPreference = 'Stop'

function Assert-Status($Response, [int] $Expected, [string] $Label) {
  if ([int] $Response.StatusCode -ne $Expected) {
    throw "$Label returned HTTP $($Response.StatusCode); expected $Expected."
  }
}

function Get-Header($Headers, [string] $Name) {
  foreach ($key in $Headers.Keys) {
    if ([string] $key -ieq $Name) {
      return [string] $Headers[$key]
    }
  }
  return ''
}

if ($FrontendUrl.Scheme -ne 'https' -or $ApiBaseUrl.Scheme -ne 'https') {
  throw 'Release smoke checks require HTTPS frontend and API URLs.'
}

$frontendOrigin = $FrontendUrl.GetLeftPart([System.UriPartial]::Authority)
$apiOrigin = $ApiBaseUrl.GetLeftPart([System.UriPartial]::Authority)
$root = Invoke-WebRequest -Uri $FrontendUrl -UseBasicParsing -TimeoutSec 30
Assert-Status $root 200 'Frontend root'
$deepLinkUri = [uri]::new($FrontendUrl, '/u/release-smoke-check')
$deepLink = Invoke-WebRequest -Uri $deepLinkUri -UseBasicParsing -TimeoutSec 30
Assert-Status $deepLink 200 'Public portfolio SPA deep link'
$csp = Get-Header $root.Headers 'Content-Security-Policy'
if (-not $csp) { throw 'Frontend response is missing Content-Security-Policy.' }
foreach ($header in @(
  @{ Name = 'X-Content-Type-Options'; Expected = 'nosniff' },
  @{ Name = 'Referrer-Policy'; Expected = 'strict-origin-when-cross-origin' },
  @{ Name = 'Permissions-Policy'; Expected = 'camera=()' }
)) {
  if ((Get-Header $root.Headers $header.Name) -notmatch [regex]::Escape($header.Expected)) {
    throw "Frontend response is missing expected $($header.Name) policy."
  }
}

$connectDirective = [regex]::Match($csp, '(?:^|;)\s*connect-src\s+([^;]+)')
if (-not $connectDirective.Success) { throw 'CSP is missing connect-src.' }
if ($apiOrigin -ne $frontendOrigin -and $connectDirective.Groups[1].Value -notlike "*$apiOrigin*") {
  throw "CSP connect-src does not allow the API origin $apiOrigin."
}

$assetMatch = [regex]::Match($root.Content, '(?:src|href)="(?<asset>/assets/[^"]+)"')
if (-not $assetMatch.Success) { throw 'Could not find a fingerprinted /assets resource in the HTML.' }
$assetUri = [uri]::new($FrontendUrl, $assetMatch.Groups['asset'].Value)
$asset = Invoke-WebRequest -Uri $assetUri -UseBasicParsing -TimeoutSec 30
Assert-Status $asset 200 'Fingerprint asset'
$assetCache = Get-Header $asset.Headers 'Cache-Control'
if ($assetCache -notmatch 'immutable' -or $assetCache -notmatch 'max-age=31536000') {
  throw 'Fingerprint asset must use one-year immutable caching.'
}

$apiOriginUri = [uri]::new($apiOrigin)
$healthUri = [uri]::new($apiOriginUri, '/health')
$health = Invoke-WebRequest -Uri $healthUri -UseBasicParsing -TimeoutSec 30
Assert-Status $health 200 'API health'

$apiBaseUri = [uri]::new("$($ApiBaseUrl.AbsoluteUri.TrimEnd('/'))/")
$refreshUri = [uri]::new($apiBaseUri, 'auth/refresh')
$preflight = Invoke-WebRequest -Uri $refreshUri -Method Options -UseBasicParsing -TimeoutSec 30 -Headers @{
  Origin = $frontendOrigin
  'Access-Control-Request-Method' = 'POST'
  'Access-Control-Request-Headers' = 'content-type,authorization'
}
if ([int] $preflight.StatusCode -lt 200 -or [int] $preflight.StatusCode -ge 300) {
  throw "Refresh CORS preflight returned HTTP $($preflight.StatusCode)."
}
if ((Get-Header $preflight.Headers 'Access-Control-Allow-Origin') -ne $frontendOrigin) {
  throw 'CORS must return the exact frontend origin in Access-Control-Allow-Origin.'
}
if ((Get-Header $preflight.Headers 'Access-Control-Allow-Credentials') -ne 'true') {
  throw 'CORS must return Access-Control-Allow-Credentials: true.'
}
if ((Get-Header $preflight.Headers 'Vary') -notmatch 'Origin') {
  throw 'CORS must include Vary: Origin.'
}
$allowedHeaders = Get-Header $preflight.Headers 'Access-Control-Allow-Headers'
foreach ($requiredHeader in @('content-type', 'authorization')) {
  if ($allowedHeaders -notmatch "(?i)(^|,\s*)$requiredHeader(\s*,|$)") {
    throw "CORS does not allow the required $requiredHeader request header."
  }
}

Write-Output 'Release smoke checks passed: frontend headers/assets, API health, and credentialed CORS preflight.'
Write-Output 'Refresh-cookie attributes and authenticated workflows require browser/manual verification; see RELEASE_CHECKLIST.md.'
