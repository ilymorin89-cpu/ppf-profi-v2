[CmdletBinding()]
param(
  [string]$RepositoryPath = (Get-Location).Path,
  [string]$Branch = "agent-hq/ppf-profi-future-2030",
  [switch]$SkipPull
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

function Invoke-Checked {
  param([string]$File, [string[]]$Arguments)
  & $File @Arguments
  if ($LASTEXITCODE -ne 0) { throw "$File $($Arguments -join ' ') failed with exit code $LASTEXITCODE" }
}

Write-Host "PPF PROFI FUTURE 2030 — local update and offline training" -ForegroundColor Cyan
if (-not (Test-Path -LiteralPath $RepositoryPath -PathType Container)) { throw "Repository folder not found: $RepositoryPath" }
Set-Location -LiteralPath $RepositoryPath

if (-not (Test-Path -LiteralPath ".git" -PathType Container)) { throw "This folder is not a Git working tree." }
$branchNow = (& git branch --show-current).Trim()
if ($LASTEXITCODE -ne 0) { throw "Cannot read current Git branch." }
if ($branchNow -ne $Branch) {
  throw "Current branch is '$branchNow'. Switch deliberately to '$Branch' after reviewing/saving your work, then rerun. No automatic branch switching is performed."
}
$status = @(& git status --porcelain)
if ($LASTEXITCODE -ne 0) { throw "Cannot inspect Git working tree." }
if ($status.Count -gt 0) { throw "Working tree is not clean. Commit or safely stash your work first; updater will not overwrite local changes." }

if (-not $SkipPull) {
  Invoke-Checked "git" @("fetch", "origin", $Branch)
  Invoke-Checked "git" @("pull", "--ff-only", "origin", $Branch)
}

if (-not (Test-Path -LiteralPath "node_modules" -PathType Container)) {
  if (-not (Test-Path -LiteralPath "package-lock.json" -PathType Leaf)) { throw "package-lock.json is missing; refusing an unpinned dependency install." }
  Invoke-Checked "npm" @("ci", "--ignore-scripts")
}

Write-Host "Running role registry and training curriculum checks..." -ForegroundColor Yellow
Invoke-Checked "npm" @("run", "agent-hq:roles:test")
Invoke-Checked "npm" @("run", "agent-hq:training:test")
Invoke-Checked "npm" @("run", "agent-hq:learning:local:test")

Write-Host "Running no-provider local training self-check..." -ForegroundColor Yellow
$env:NODE_ENV = "test"
$env:OPENAI_API_KEY = ""
$env:AGENT_HQ_TRAINING_NO_PROVIDER = "1"
Invoke-Checked "node" @("scripts/agent-hq-training-local.mjs", "check")
Remove-Item Env:\AGENT_HQ_TRAINING_NO_PROVIDER -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "Completed: source branch updated (fast-forward only), curriculum validated, local tests passed." -ForegroundColor Green
Write-Host "No OpenAI/API calls, production writes, deployments, external messages or publishing were performed."
Write-Host "This updates agent instructions and validates learning assets; it does not fine-tune model weights."
