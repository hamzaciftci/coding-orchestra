<#
  Coding Orchestra installer for Windows (PowerShell 5.1+).
  Copies the skills into the directory your agent scans for Agent Skills.

  Usage:
    ./install.ps1                      English skills -> ~/.claude/skills (Claude Code)
    ./install.ps1 -Agent codex         -> ~/.agents/skills (Codex)
    ./install.ps1 -Agent all           both of the above
    ./install.ps1 -Lang tr             Turkish skills (also: -Tr, -En)
    ./install.ps1 -Project             install into the current project instead of your home
    ./install.ps1 -Dir PATH            install into the project at PATH
    ./install.ps1 -Skill a,b           only these skills
    ./install.ps1 -PruneLegacy         remove v1 skills that no longer exist in v2
    ./install.ps1 -Force               replace a same-named skill that is not from Coding Orchestra
    ./install.ps1 -DryRun              show what would happen, change nothing
#>
[CmdletBinding()]
param(
  [ValidateSet("claude", "codex", "all")]
  [string]$Agent = "claude",
  [ValidateSet("en", "tr")]
  [string]$Lang = "en",
  [switch]$En,
  [switch]$Tr,
  [switch]$Project,
  [string]$Dir,
  [string[]]$Skill = @(),
  [switch]$PruneLegacy,
  [switch]$Force,
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"

if (($Tr -and $En) -or ($PSBoundParameters.ContainsKey("Lang") -and
    (($Tr -and $Lang -ne "tr") -or ($En -and $Lang -ne "en")))) { throw "Conflicting languages" }
if ($Tr) { $Lang = "tr" }
$Src = Join-Path $PSScriptRoot "skills"
$Other = Join-Path $PSScriptRoot "locales/tr/skills"
if ($Lang -eq "tr") { $Src, $Other = $Other, $Src }
$Catalog = Get-Content -LiteralPath (Join-Path $PSScriptRoot "installer/releases.sha256") -Encoding UTF8
$Legacy = @("general-coding", "bug-fix-refactor", "fullstack-delivery", "ui-ux-polish")

$Base = $HOME
if ($Project) { $Base = (Get-Location).Path }
if ($PSBoundParameters.ContainsKey("Dir")) {
  if ($Project) { throw "Choose -Dir or -Project" }
  if ([string]::IsNullOrWhiteSpace($Dir)) { throw "Missing directory" }
  $Base = $Dir
}
$Root = Get-Item -LiteralPath $Base -Force
if ($Root -isnot [IO.DirectoryInfo] -or $null -eq $Root.Parent) { throw "Invalid directory or filesystem root: $Base" }
$Targets = @()
if ($Agent -ne "codex") { $Targets += Join-Path $Root.FullName ".claude" }
if ($Agent -ne "claude") { $Targets += Join-Path $Root.FullName ".agents" }

function Assert-Directory([string]$Path) {
  if (Test-Path -LiteralPath $Path) {
    $entry = Get-Item -LiteralPath $Path -Force
    if ($entry -isnot [IO.DirectoryInfo] -or ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
      throw "Unsafe directory: $Path"
    }
  }
}

# Include every file and directory, even hidden ones. Never traverse links.
function Get-TreeRecords([IO.DirectoryInfo]$Directory, [string]$Prefix, $Hasher) {
  foreach ($entry in $Directory.EnumerateFileSystemInfos()) {
    $rel = "$Prefix/$($entry.Name)"
    if (($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $entry.Name.Contains([char]10)) {
      throw "Unsafe entry: $rel"
    }
    if ($entry -is [IO.DirectoryInfo]) {
      "D $rel"
      Get-TreeRecords $entry $rel $Hasher
    } else {
      $stream = $entry.OpenRead()
      try { $digest = [BitConverter]::ToString($Hasher.ComputeHash($stream)).Replace("-", "").ToLowerInvariant() }
      finally { $stream.Dispose() }
      "F $digest $rel"
    }
  }
}

function Get-Fingerprint([string]$Path) {
  Assert-Directory $Path
  $hasher = [Security.Cryptography.SHA256]::Create()
  try {
    [string[]]$records = @(Get-TreeRecords ([IO.DirectoryInfo]$Path) "." $hasher)
    [Array]::Sort($records, [StringComparer]::Ordinal)
    $text = if ($records.Length) { ($records -join "`n") + "`n" } else { "" }
    return [BitConverter]::ToString($hasher.ComputeHash([Text.Encoding]::UTF8.GetBytes($text))).Replace("-", "").ToLowerInvariant()
  } finally { $hasher.Dispose() }
}

# Stage outside the scanned directory. Rename on the same volume, restoring
# the old directory on failure and retaining a backup if restoration fails.
function Set-SkillDirectory($ParentDir, $Dest, $Before, $Source, $Expected, $Keep) {
  $stage = Join-Path $ParentDir (".coding-orchestra." + [Guid]::NewGuid().ToString("N"))
  $old = Join-Path $stage "old"
  $new = Join-Path $stage "new"
  [void][IO.Directory]::CreateDirectory($stage)
  $active = $false
  try {
    if ($Source) {
      Copy-Item -LiteralPath $Source -Destination $new -Recurse -Force
      if ((Get-Fingerprint $new) -cne $Expected) { throw "Incomplete copy: $Source" }
    }
    if ($Before) {
      [IO.Directory]::Move($Dest, $old)
      if ((Get-Fingerprint $old) -cne $Before) { throw "Destination changed: $Dest" }
    }
    if ($Source) { [IO.Directory]::Move($new, $Dest) }
    $active = $true
  } finally {
    if (!$active -and [IO.Directory]::Exists($old)) {
      try { [IO.Directory]::Move($old, $Dest) }
      catch { throw "Restore failed. Backup retained: $old. $_" }
    }
    if ($active -and $Keep) { Write-Host "Backup retained: $old" }
    else { [IO.Directory]::Delete($stage, $true) }
  }
}

$Items = @(Get-ChildItem -LiteralPath $Src -Directory | Where-Object {
  Test-Path -LiteralPath (Join-Path $_.FullName "SKILL.md") -PathType Leaf
} | Sort-Object Name)
if (!$Items.Count) { throw "No skills found: $Src" }
foreach ($s in $Skill) {
  if ($s -cnotmatch '^[a-z0-9]+(-[a-z0-9]+)*$' -or $Items.Name -cnotcontains $s) { throw "No such skill: $s" }
}
foreach ($parentDir in $Targets) {
  Assert-Directory $parentDir
  Assert-Directory (Join-Path $parentDir "skills")
}

$status = 0
if ($DryRun) { Write-Host "Dry run: no changes" }
foreach ($parentDir in $Targets) {
  $target = Join-Path $parentDir "skills"
  Write-Host "Coding Orchestra ($Lang) -> $target"
  foreach ($item in $Items) {
    $name = $item.Name
    if ($Skill.Count -and $Skill -cnotcontains $name) { continue }
    $expected = Get-Fingerprint $item.FullName
    $dest = Join-Path $target $name
    Assert-Directory $dest
    $before = $null
    $keep = $false
    if ([IO.Directory]::Exists($dest)) {
      $before = Get-Fingerprint $dest
      if ($before -ceq $expected) { Write-Host "  unchanged $name"; continue }
      if ($Catalog -cnotcontains "$name $before" -and $before -cne (Get-Fingerprint (Join-Path $Other $name))) {
        if (!$Force) {
          Write-Host "  skip $name (local changes or different skill. Use -Force to back up and replace)"
          $status = 2
          continue
        }
        $keep = $true
        Write-Host "  back up $name"
      }
    }
    Write-Host "  install $name"
    if (!$DryRun) {
      [void][IO.Directory]::CreateDirectory($target)
      Set-SkillDirectory $parentDir $dest $before $item.FullName $expected $keep
    }
  }
  foreach ($name in $Legacy) {
    $dest = Join-Path $target $name
    Assert-Directory $dest
    if (![IO.Directory]::Exists($dest)) { continue }
    if (!$PruneLegacy) { Write-Host "  check legacy $name (-PruneLegacy)"; continue }
    $before = Get-Fingerprint $dest
    if ($Catalog -cnotcontains "$name $before") {
      Write-Host "  skip modified or unknown legacy $name"
      $status = 2
      continue
    }
    Write-Host "  remove legacy $name"
    if (!$DryRun) { Set-SkillDirectory $parentDir $dest $before $null $null $false }
  }
}
exit $status
