# One-time setup for the Cloudflare demo:
#   1. creates the tables in your Neon database and loads the content
#   2. signs you in to Cloudflare (Wrangler) if needed
#   3. stores the settings on the Worker as encrypted secrets (live immediately)
# The connection string is typed by you and never written to disk or printed.

param([switch]$SkipDatabase)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

Write-Host ""
Write-Host "Paste your Neon connection string (Neon > Connect, 'Connection pooling' OFF)." -ForegroundColor Yellow
Write-Host "It starts with postgresql:// . It will not be shown as you paste." -ForegroundColor Yellow
$secure = Read-Host "DATABASE_URL" -AsSecureString
$db = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
if (-not $db.StartsWith("postgres")) { throw "That does not look like a postgresql:// connection string." }

if (-not $SkipDatabase) {
  Write-Host "`n[1/3] Creating tables and loading content in Neon..." -ForegroundColor Cyan
  $env:DATABASE_URL = $db
  npx prisma migrate deploy
  if ($LASTEXITCODE -ne 0) { throw "Migration failed." }
  npm run db:seed
  if ($LASTEXITCODE -ne 0) { throw "Seeding failed." }
  Remove-Item Env:DATABASE_URL
}

Write-Host "`n[2/3] Checking Cloudflare sign-in..." -ForegroundColor Cyan
npx wrangler whoami 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) { npx wrangler login }
# Make sure this is the account that owns the live site before writing anything.
$who = (npx wrangler whoami 2>&1 | Out-String)
Write-Host $who
$answer = Read-Host "Is this the Cloudflare account that hosts mynextbirth.omkardbz123.workers.dev? (y/n)"
if ($answer -ne "y") { throw "Stopped. Run 'npx wrangler logout', then run this script again and sign in with the right account." }

function New-Random { -join ((48..57) + (97..122) | Get-Random -Count 40 | ForEach-Object { [char]$_ }) }
$secrets = [ordered]@{
  DATABASE_URL         = $db
  APP_URL              = "https://mynextbirth.omkardbz123.workers.dev"
  NEXT_PUBLIC_SITE_URL = "https://mynextbirth.omkardbz123.workers.dev"
  IP_HASH_SALT         = (New-Random)
  ASSIGNMENT_SEED      = (New-Random)
}

Write-Host "`n[3/3] Saving settings to the Worker..." -ForegroundColor Cyan
foreach ($k in $secrets.Keys) {
  $secrets[$k] | npx wrangler secret put $k
  if ($LASTEXITCODE -ne 0) { throw "Could not save $k." }
}
$db = $null

Write-Host "`nDone. Open https://mynextbirth.omkardbz123.workers.dev/api/health - it should say db: ok." -ForegroundColor Green
