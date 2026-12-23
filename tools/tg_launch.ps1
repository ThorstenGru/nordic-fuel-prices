# Launches the Belgian Telegram price-alert bot (docs/OPERATIONS.md 5b). Run once by the owner, after creating the bot with @BotFather.
# Asks for the bot token with hidden input; the two other secrets are made here. No secret is printed or written to disk. Safe to run again.
$ErrorActionPreference = 'Stop'
$OutputEncoding = New-Object System.Text.ASCIIEncoding
$repo = 'ThorstenGru/nordic-fuel-prices'
function Assert-Ok($what) { if ($LASTEXITCODE -ne 0) { throw "$what failed. Fix the message above and run this script again." } }
function New-Secret { $b = New-Object byte[] 32; $r = [Security.Cryptography.RandomNumberGenerator]::Create(); $r.GetBytes($b); -join ($b | ForEach-Object { $_.ToString('x2') }) }

$sec = Read-Host 'Paste the bot token from @BotFather (input stays hidden)' -AsSecureString
$token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)).Trim()
if ($token -notmatch '^\d+:[A-Za-z0-9_-]{30,}$') { throw 'That does not look like a bot token.' }
try { $me = Invoke-RestMethod "https://api.telegram.org/bot$token/getMe" } catch { throw 'Telegram did not accept this token.' }
Write-Host "Bot found: @$($me.result.username)"

$secrets = [ordered]@{ TG_BOT_TOKEN = $token; TG_WEBHOOK_SECRET = (New-Secret); TG_JOB_SECRET = (New-Secret) }
gh auth status; Assert-Ok 'GitHub sign-in (run: gh auth login)'
Push-Location (Join-Path $PSScriptRoot '..\worker\route')
try {
  npx.cmd --yes wrangler login; Assert-Ok 'Cloudflare sign-in'
  npx.cmd --yes wrangler d1 execute efp-poll --remote --yes --file schema.sql; Assert-Ok 'Database table'
  npx.cmd --yes wrangler deploy; Assert-Ok 'Worker deploy'
  foreach ($k in $secrets.Keys) { $secrets[$k] | npx.cmd --yes wrangler secret put $k; Assert-Ok "Cloudflare secret $k" }
  foreach ($k in $secrets.Keys) { $secrets[$k] | gh secret set $k --repo $repo; Assert-Ok "GitHub secret $k" }
} finally { Pop-Location }
gh workflow run tg-setup.yml --repo $repo; Assert-Ok 'Bot setup workflow'
Write-Host "Done. In about a minute, open https://t.me/$($me.result.username), send /start and share a location in Belgium."
