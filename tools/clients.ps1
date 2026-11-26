<#
Brand (client) folders for the Frameforge video editor and the content head.

  .\tools\clients.ps1 list
  .\tools\clients.ps1 find "acme shoes"
  .\tools\clients.ps1 new-client "Acme" -Aliases "acme" -Industry "Retail" -Location "City"
  .\tools\clients.ps1 new-video sharma-sweets "Diwali offer reel"
  .\tools\clients.ps1 content-init <slug or all>    adds the content folders and templates (never overwrites)
  .\tools\clients.ps1 content-status                which brands are active for content, on which platforms
  .\tools\clients.ps1 sync                          creates missing user folders, copies new exports into 4 Edited Video,
                                                    moves archived projects to _Archive, refreshes every _STATUS.md
  .\tools\clients.ps1 status [slug|all]             rebuilds VIDEO/<Brand>/_STATUS.md (what is waiting on you)

Every brand has ONE home: brands/<slug>/ with CLIENT.md, client.json, brand/, source/, notes/, research/,
and the content brain (strategy/, platforms/, plan/, pieces/, analytics/).
Video build code lives in motion-studio/src/clients/<slug>/videos/<video-slug>/ (client.json "videosRoot").
User hand-off: VIDEO/<Brand>/<Video>/ (1 Reference, 2 Raw Video, 3 Assets, 4 Edited Video),
VIDEO/<Brand>/_Reference/ and VIDEO/<Brand>/_Content/ (1 This Week, 2 Ready to Post, 3 Drop Insights Here, 4 Reports).
#>
param(
  [Parameter(Position = 0)][ValidateSet('list', 'find', 'new-client', 'new-video', 'sync', 'content-init', 'content-status', 'status')][string]$Command = 'list',
  [Parameter(Position = 1)][string]$Name,
  [Parameter(Position = 2)][string]$VideoName,
  [string[]]$Aliases = @(),
  [string]$Industry = '',
  [string]$Location = ''
)
$ErrorActionPreference = 'Stop'
$Workspace = Split-Path $PSScriptRoot -Parent
$BrandsRoot = Join-Path $Workspace 'brands'
$CodeRoot = Join-Path $Workspace 'motion-studio\src\clients'
$TemplatesRoot = Join-Path $Workspace 'content-head\templates\brand'
$UserRoot = Join-Path $Workspace 'VIDEO'
$Platforms = 'instagram', 'linkedin', 'x'
$PlatformNames = @{ instagram = 'Instagram'; linkedin = 'LinkedIn'; x = 'X' }
$UserSubfolders = '1 Reference', '2 Raw Video', '3 Assets', '4 Edited Video'
$ClientRefSubfolders = 'Reels', 'Carousels and Posts', 'Brand and Logo', 'Audio and Music', 'Other'
$ContentUserFolders = '0 Record Voice', '1 This Week','2 Ready to Post\Instagram', '2 Ready to Post\LinkedIn', '2 Ready to Post\X', '3 Drop Insights Here', '4 Reports'
$StrategyFiles = 'brand-voice.md', 'audience.md', 'offer-and-claims.md', 'pillars.md', 'posting-playbook.md', 'moments-calendar.md', 'competitors.md', 'research-topics.md', 'rejected-and-preferences.md'

function ConvertTo-FolderName([string]$text) {
  (($text -replace '[<>:"/\\|?*]', ' ') -replace '\s+', ' ').Trim().TrimEnd('.')
}

function ConvertTo-Slug([string]$text) {
  (($text.ToLowerInvariant() -replace '[^a-z0-9]+', '-').Trim('-'))
}

function New-ClientRefFolder([string]$clientName) {
  $dir = Join-Path (Join-Path $UserRoot (ConvertTo-FolderName $clientName)) '_Reference'
  foreach ($sub in $ClientRefSubfolders) { New-Item -ItemType Directory -Force (Join-Path $dir $sub) | Out-Null }
  $dir
}

function Test-Archived($video) {
  "$($video.status)".ToLowerInvariant().StartsWith('archived')
}

function Get-UserVideoFolder($client, $video) {
  $brandDir = Join-Path $UserRoot (ConvertTo-FolderName $client.name)
  if (Test-Archived $video) {
    # Archived projects live in VIDEO/<Brand>/_Archive/<Video>. Move an old live folder there; never create empty ones.
    $live = Join-Path $brandDir (ConvertTo-FolderName $video.name)
    $dir = Join-Path (Join-Path $brandDir '_Archive') (ConvertTo-FolderName $video.name)
    if ((Test-Path $live) -and -not (Test-Path $dir)) {
      New-Item -ItemType Directory -Force (Join-Path $brandDir '_Archive') | Out-Null
      Move-Item $live $dir
    }
    return $dir
  }
  $dir = Join-Path $brandDir (ConvertTo-FolderName $video.name)
  foreach ($sub in $UserSubfolders) { New-Item -ItemType Directory -Force (Join-Path $dir $sub) | Out-Null }
  $dir
}

function Initialize-UserFolders([string]$clientName) {
  $brandDir = Join-Path $UserRoot (ConvertTo-FolderName $clientName)
  foreach ($sub in $ContentUserFolders) { New-Item -ItemType Directory -Force (Join-Path $brandDir "_Content\$sub") | Out-Null }
  New-Item -ItemType Directory -Force (Join-Path $brandDir '_Archive') | Out-Null
  New-Item -ItemType Directory -Force (Join-Path $UserRoot '_Inbox') | Out-Null
}

function Get-CodePath($client) {
  if ($client.PSObject.Properties.Name -contains 'videosRoot' -and $client.videosRoot) { Join-Path $Workspace ($client.videosRoot -replace '/', '\') }
  else { Join-Path $CodeRoot $client.slug }
}

function Copy-Exports($client, $video, $userDir) {
  $out = Join-Path $userDir '4 Edited Video'
  $n = 0
  $files = @()
  $src = Join-Path (Get-CodePath $client) ("videos\{0}\exports" -f $video.slug)
  if (Test-Path $src) {
    $files += Get-ChildItem $src -File | Where-Object { $_.Extension -match '^\.(mp4|mov|webm|png|jpe?g|gif|pdf)$' }
  }
  # Also the file recorded as latestExport (some older projects export next to the code, not into exports/)
  if ($video.PSObject.Properties.Name -contains 'latestExport' -and $video.latestExport) {
    $le = Join-Path (Get-CodePath $client) ($video.latestExport -replace '/', '\')
    if (Test-Path $le -PathType Leaf) { $files += Get-Item $le }
  }
  foreach ($f in $files) {
    $dest = Join-Path $out $f.Name
    if (-not (Test-Path $dest)) { Copy-Item $f.FullName $dest; $n++ }
  }
  $n
}

function Get-Clients {
  Get-ChildItem $BrandsRoot -Directory | Where-Object { $_.Name -notlike '_*' -and (Test-Path (Join-Path $_.FullName 'client.json')) } | ForEach-Object {
    $data = Get-Content (Join-Path $_.FullName 'client.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $data | Add-Member -NotePropertyName path -NotePropertyValue $_.FullName -PassThru
  }
}

function Find-Client([string]$q) {
  Get-Clients | Where-Object { $_.slug -eq $q -or $_.name -eq $q -or ($_.aliases -contains $q.ToLowerInvariant()) } | Select-Object -First 1
}

function Save-ClientJson($client) {
  $file = Join-Path $client.path 'client.json'
  $copy = $client | Select-Object -Property * -ExcludeProperty path
  $copy | ConvertTo-Json -Depth 10 | Set-Content $file -Encoding UTF8
}

function Show-Client($c) {
  Write-Output ("{0}  ({1})" -f $c.name, $c.slug)
  Write-Output ("  brand  : {0}" -f $c.path)
  Write-Output ("  code   : {0}" -f (Get-CodePath $c))
  if ($c.PSObject.Properties.Name -contains 'content' -and $c.content) {
    $on = @($Platforms | Where-Object { $c.content.platforms.$_.active }) -join ', '
    Write-Output ("  content: {0}  platforms: {1}" -f $(if ($c.content.active) { 'active' } else { 'not active' }), $(if ($on) { $on } else { 'none yet' }))
  }
  foreach ($v in @($c.videos)) {
    if ($v) { Write-Output ("  video  : {0,-24} {1}  [{2}]" -f $v.slug, $v.name, $v.status) }
  }
}

function Copy-Template([string]$templateName, [string]$dest, [string]$brandName, [string]$platform = '') {
  if (Test-Path $dest) { return $false }
  $src = Join-Path $TemplatesRoot $templateName
  $text = Get-Content $src -Raw -Encoding UTF8
  $text = $text.Replace('{{BRAND}}', $brandName).Replace('{{PLATFORM}}', $platform)
  New-Item -ItemType Directory -Force (Split-Path $dest -Parent) | Out-Null
  Set-Content $dest $text -Encoding UTF8
  $true
}

function Initialize-Content($c) {
  $made = 0
  foreach ($sub in 'strategy', 'research', 'plan\radar', 'pieces', 'analytics\reports', 'analytics\raw', 'notes') {
    New-Item -ItemType Directory -Force (Join-Path $c.path $sub) | Out-Null
  }
  foreach ($f in $StrategyFiles) { if (Copy-Template $f (Join-Path $c.path "strategy\$f") $c.name) { $made++ } }
  foreach ($p in $Platforms) {
    if (Copy-Template 'account.md' (Join-Path $c.path "platforms\$p\account.md") $c.name $PlatformNames[$p]) { $made++ }
    New-Item -ItemType Directory -Force (Join-Path $c.path "analytics\$p") | Out-Null
  }
  if (Copy-Template 'ideas-log.md' (Join-Path $c.path 'plan\ideas-log.md') $c.name) { $made++ }
  if (Copy-Template 'panel-log.md' (Join-Path $c.path 'plan\panel-log.md') $c.name) { $made++ }
  if (Copy-Template 'experiments.md' (Join-Path $c.path 'analytics\experiments.md') $c.name) { $made++ }
  $dna = Join-Path $c.path 'plan\content-dna.csv'
  if (-not (Test-Path $dna)) {
    'id,piece,platform,topic,hook_type,format,emotion,structure,persona,funnel,cta,market,length_s,style,variant,status' | Set-Content $dna -Encoding UTF8
    $made++
  }
  $metrics = Join-Path $c.path 'analytics\metrics.csv'
  if (-not (Test-Path $metrics)) {
    'date_posted,platform,piece,format,hook,window,views_or_impressions,reach,avg_watch_s,skip_rate_or_hold,likes,comments,shares_or_sends,saves_or_bookmarks,follows,profile_visits,link_clicks,notes' | Set-Content $metrics -Encoding UTF8
    $made++
  }
  $udir = Join-Path (Join-Path $UserRoot (ConvertTo-FolderName $c.name)) '_Content'
  Initialize-UserFolders $c.name
  if ($c.PSObject.Properties.Name -notcontains 'content' -or -not $c.content) {
    $plat = [ordered]@{}
    foreach ($p in $Platforms) { $plat[$p] = [ordered]@{ active = $false; handle = ''; accountType = '' } }
    $content = [ordered]@{
      active = $false; markets = @(); timezones = @(); language = 'English'
      platforms = $plat; sheetId = ''; researchVault = ''; openDecisions = @()
    }
    $c | Add-Member -NotePropertyName content -NotePropertyValue ([pscustomobject]$content) -Force
    Save-ClientJson $c
    $made++
  }
  if ($c.PSObject.Properties.Name -notcontains 'videosRoot') {
    $c | Add-Member -NotePropertyName videosRoot -NotePropertyValue ("motion-studio/src/clients/{0}" -f $c.slug) -Force
    Save-ClientJson $c
  }
  Write-Output ("{0}: content folders ready ({1} new item(s)); user folder {2}" -f $c.name, $made, $udir)
}

switch ($Command) {
  'list' {
    Get-Clients | ForEach-Object { Show-Client $_; Write-Output '' }
  }

  'find' {
    if (-not $Name) { throw 'Usage: clients.ps1 find "<words from the request>"' }
    $q = $Name.ToLowerInvariant()
    $scored = foreach ($c in Get-Clients) {
      $score = 0
      $terms = @($c.slug, $c.name) + @($c.aliases)
      foreach ($t in $terms) {
        if (-not $t) { continue }
        $t = $t.ToLowerInvariant()
        if ($q -eq $t) { $score += 100 }
        elseif ($q.Contains($t)) { $score += 20 + $t.Length }
        elseif ($t.Contains($q)) { $score += 10 + $q.Length }
      }
      foreach ($v in @($c.videos)) {
        if (-not $v) { continue }
        foreach ($t in @($v.slug, $v.name)) {
          $t = "$t".ToLowerInvariant()
          if ($t -and ($q.Contains($t) -or $t.Contains($q))) { $score += 5 }
        }
      }
      if ($score -gt 0) { [pscustomobject]@{ score = $score; client = $c } }
    }
    $scored = @($scored | Sort-Object score -Descending)
    if ($scored.Count -eq 0) {
      Write-Output "No brand matches '$Name'. Ask the user which brand this is, or create it with: clients.ps1 new-client `"<Brand name>`""
    } else {
      foreach ($s in $scored) { Write-Output ("[match score {0}]" -f $s.score); Show-Client $s.client; Write-Output '' }
      if ($scored.Count -gt 1 -and $scored[0].score -eq $scored[1].score) { Write-Output 'More than one brand matches equally. Ask the user which one.' }
    }
  }

  'new-client' {
    if (-not $Name) { throw 'Usage: clients.ps1 new-client "<Brand name>" [-Aliases a,b] [-Industry x] [-Location y]' }
    $slug = ConvertTo-Slug $Name
    $dir = Join-Path $BrandsRoot $slug
    if (Test-Path $dir) { throw "Brand folder already exists: $dir" }
    foreach ($sub in 'brand', 'source', 'notes') { New-Item -ItemType Directory -Force (Join-Path $dir $sub) | Out-Null }
    New-Item -ItemType Directory -Force (Join-Path $CodeRoot "$slug\videos") | Out-Null
    $template = Get-Content (Join-Path $BrandsRoot '_template\CLIENT.md') -Raw -Encoding UTF8
    $template.Replace('{{CLIENT_NAME}}', $Name).Replace('{{CLIENT_SLUG}}', $slug).Replace('{{INDUSTRY}}', $Industry).Replace('{{LOCATION}}', $Location) |
      Set-Content (Join-Path $dir 'CLIENT.md') -Encoding UTF8
    $aliasList = @($Name.ToLowerInvariant()) + @($Aliases | ForEach-Object { $_.ToLowerInvariant() }) | Select-Object -Unique
    $client = [ordered]@{
      slug = $slug; name = $Name; aliases = @($aliasList); industry = $Industry; location = $Location; status = 'active'
      videosRoot = "motion-studio/src/clients/$slug"
      contact = [ordered]@{ phone = ''; whatsapp = ''; instagram = ''; website = ''; email = '' }
      brand = [ordered]@{ logo = ''; palette = [ordered]@{}; fonts = ''; tone = '' }
      voice = [ordered]@{ default = '' }
      rules = @()
      videos = @()
    }
    $client | ConvertTo-Json -Depth 10 | Set-Content (Join-Path $dir 'client.json') -Encoding UTF8
    New-Item -ItemType Directory -Force (Join-Path $UserRoot (ConvertTo-FolderName $Name)) | Out-Null
    New-ClientRefFolder $Name | Out-Null
    $c = Find-Client $slug
    Initialize-Content $c
    Write-Output "Created brand $Name at $dir"
    Write-Output ("User folder: {0}" -f (Join-Path $UserRoot (ConvertTo-FolderName $Name)))
    Write-Output 'Next: run /brand-setup to fill in the profile, strategy and platform accounts.'
  }

  'new-video' {
    if (-not $Name -or -not $VideoName) { throw 'Usage: clients.ps1 new-video <brand-slug or name> "<Video name>"' }
    $client = Find-Client $Name
    if (-not $client) { throw "Unknown brand '$Name'. Run: clients.ps1 find `"$Name`"" }
    $vslug = ConvertTo-Slug $VideoName
    $vdir = Join-Path (Get-CodePath $client) "videos\$vslug"
    if (Test-Path $vdir) { throw "Video folder already exists: $vdir" }
    foreach ($sub in 'assets\footage', 'assets\audio', 'assets\voiceover', 'assets\graphics', 'notes', 'exports', 'versions') {
      New-Item -ItemType Directory -Force (Join-Path $vdir $sub) | Out-Null
    }
    $readme = Get-Content (Join-Path $BrandsRoot '_template\VIDEO-README.md') -Raw -Encoding UTF8
    $readme.Replace('{{VIDEO_NAME}}', $VideoName).Replace('{{VIDEO_SLUG}}', $vslug).Replace('{{CLIENT_NAME}}', $client.name).Replace('{{CLIENT_SLUG}}', $client.slug) |
      Set-Content (Join-Path $vdir 'README.md') -Encoding UTF8
    "# $VideoName script`n`nBrand: $($client.name)`n`n" | Set-Content (Join-Path $vdir 'script.md') -Encoding UTF8
    "# Asset credits and licenses`n`n| File | Source | License |`n| --- | --- | --- |`n" | Set-Content (Join-Path $vdir 'notes\credits.md') -Encoding UTF8
    $entry = [pscustomobject][ordered]@{
      slug = $vslug; name = $VideoName; status = 'in progress'; currentVersion = 'v1'
      folder = "videos/$vslug"; source = ''; composition = ''
      runtimeAssets = "motion-studio/public/clients/$($client.slug)/$vslug/"; latestExport = ''
      userFolder = ''
    }
    $udir = Get-UserVideoFolder $client $entry
    $entry.userFolder = $udir.Substring($Workspace.Length + 1).Replace('\', '/')
    $client.videos = @(@($client.videos | Where-Object { $_ }) + $entry)
    Save-ClientJson $client
    Write-Output "Created video '$VideoName' for $($client.name) at $vdir"
    Write-Output "User folder: $udir"
  }

  'content-init' {
    if (-not $Name) { throw 'Usage: clients.ps1 content-init <brand-slug|all>' }
    $targets = if ($Name -eq 'all') { Get-Clients } else { @(Find-Client $Name) }
    if (-not $targets -or -not $targets[0]) { throw "Unknown brand '$Name'. Run: clients.ps1 find `"$Name`"" }
    foreach ($c in $targets) { Initialize-Content $c }
  }

  'content-status' {
    foreach ($c in Get-Clients) {
      $active = $c.PSObject.Properties.Name -contains 'content' -and $c.content -and $c.content.active
      $on = if ($c.content) { @($Platforms | Where-Object { $c.content.platforms.$_.active }) -join ', ' } else { '' }
      $ideas = Join-Path $c.path 'plan\ideas-log.md'
      $n = if (Test-Path $ideas) { @(Get-Content $ideas -Encoding UTF8 | Where-Object { $_ -match '^\| [A-Z]+[0-9]+ \|' }).Count } else { 0 }
      Write-Output ("{0,-26} content: {1,-10} platforms: {2,-26} ideas logged: {3}" -f $c.name, $(if ($active) { 'active' } else { 'off' }), $(if ($on) { $on } else { '-' }), $n)
    }
  }

  'sync' {
    foreach ($c in Get-Clients) {
      New-Item -ItemType Directory -Force (Join-Path $UserRoot (ConvertTo-FolderName $c.name)) | Out-Null
      New-ClientRefFolder $c.name | Out-Null
      Initialize-UserFolders $c.name
      $changed = $false
      foreach ($v in @($c.videos)) {
        if (-not $v) { continue }
        $udir = Get-UserVideoFolder $c $v
        $rel = $udir.Substring($Workspace.Length + 1).Replace('\', '/')
        if ($v.PSObject.Properties.Name -notcontains 'userFolder') { $v | Add-Member -NotePropertyName userFolder -NotePropertyValue $rel; $changed = $true }
        elseif ($v.userFolder -ne $rel) { $v.userFolder = $rel; $changed = $true }
        if (Test-Archived $v) { Write-Output ("{0} / {1}: archived ({2})" -f $c.name, $v.name, $rel); continue }
        $n = Copy-Exports $c $v $udir
        Write-Output ("{0} / {1}: {2} new file(s) copied" -f $c.name, $v.name, $n)
      }
      if ($changed) { Save-ClientJson $c }
    }
    & python (Join-Path $Workspace 'content-head\tools\status.py') all
  }

  'status' {
    # Rebuilds VIDEO/<Brand>/_STATUS.md (what's waiting on the user, ready to post, in progress).
    $target = if ($Name) { $Name } else { 'all' }
    & python (Join-Path $Workspace 'content-head\tools\status.py') $target
  }
}
