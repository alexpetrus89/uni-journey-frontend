# security-check.ps1
# Looks for secrets in this repository's whole Git history, the same on a developer's machine and in CI:
#
#   .\maintenance\security\security-check.ps1                # the check (seconds)
#   .\maintenance\security\security-check.ps1 -InstallHook   # the same before every commit, staged changes only
#
# It needs Docker only: gitleaks runs in a throwaway container (pinned by digest, limited memory, no
# network, repository mounted read-only). The code itself is checked by ESLint (npx ng lint) and CodeQL.
# Exit code 1 = findings, or a tool that could not run (the message says which): never a silent pass.
# What to do with a finding: maintenance/security/README.md

param([switch]$InstallHook)

$ErrorActionPreference = "Stop"
$gitleaks = "zricethezav/gitleaks:v8.30.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f"
$repository = (Resolve-Path "$PSScriptRoot/../..").Path

if ($InstallHook) {
    git -C $repository config core.hooksPath .githooks
    if ($LASTEXITCODE -ne 0) { throw "git config failed." }
    Write-Host "✅ gitleaks now checks the staged changes before every commit (undo: git config --unset core.hooksPath)."
    return
}

docker info --format '{{.ServerVersion}}' *> $null
if ($LASTEXITCODE -ne 0) { throw "Docker is not running: start Docker Desktop and try again." }

# safe.directory: inside the container the files belong to another user, Git would refuse them
$gitTrust = @("-e", "GIT_CONFIG_COUNT=1", "-e", "GIT_CONFIG_KEY_0=safe.directory", "-e", "GIT_CONFIG_VALUE_0=*")
docker run --rm --network none --memory 1g @gitTrust -v "${repository}:/src:ro" $gitleaks git /src --redact --no-banner --exit-code 3
if ($LASTEXITCODE -eq 3) {
    Write-Host "🛑 Secrets found. See maintenance/security/README.md"
    exit 1
}
if ($LASTEXITCODE -ne 0) { throw "gitleaks could not run (exit code $LASTEXITCODE): nothing was checked." }
Write-Host "✅ No secrets."
