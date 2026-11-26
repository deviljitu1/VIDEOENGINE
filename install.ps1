# Links this repo's skills and agents into ~/.claude so every Claude Code chat can use them.
# Safe to re-run. It never deletes a real folder or file: a name clash is reported and skipped.
$ErrorActionPreference = 'Stop'
$Root       = $PSScriptRoot
$UserClaude = Join-Path $env:USERPROFILE '.claude'
$UserSkills = Join-Path $UserClaude 'skills'
$UserAgents = Join-Path $UserClaude 'agents'
New-Item -ItemType Directory -Force $UserSkills | Out-Null

function Set-Link([string]$link, [string]$target) {
    if (Test-Path $link) {
        $item = Get-Item $link -Force
        if ($item.LinkType -eq 'Junction' -or $item.LinkType -eq 'SymbolicLink') {
            if (@($item.Target) -contains $target) { Write-Host "ok      $link"; return }
            Remove-Item $link -Force   # removes only the link, not its target
        } else { Write-Host "SKIPPED $link (a real folder with this name exists)"; return }
    }
    New-Item -ItemType Junction -Path $link -Target $target | Out-Null
    Write-Host "linked  $link"
}

Get-ChildItem (Join-Path $Root 'skills') -Directory | ForEach-Object { Set-Link (Join-Path $UserSkills $_.Name) $_.FullName }

if ((Test-Path $UserAgents) -and (Get-Item $UserAgents -Force).LinkType) {
    Write-Host "~/.claude/agents is a link to another folder; copy the files from $Root\agents there yourself."
} else {
    New-Item -ItemType Directory -Force $UserAgents | Out-Null
    Get-ChildItem (Join-Path $Root 'agents') -Filter *.md | ForEach-Object {
        $dest = Join-Path $UserAgents $_.Name
        if (Test-Path $dest) { Write-Host "SKIPPED agent $($_.Name) (already exists)" }
        else { New-Item -ItemType HardLink -Path $dest -Target $_.FullName | Out-Null; Write-Host "linked  agent $($_.Name)" }
    }
}
Write-Host ''
Write-Host 'Done. Start a new Claude Code chat so the skills and agents load.'
