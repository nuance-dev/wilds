# Installs Wilds on Windows, or updates it.
#
#   irm https://raw.githubusercontent.com/nuance-dev/wilds/main/install.ps1 | iex
#
# It downloads one file from this repository's releases, checks it, and puts everything in
# %USERPROFILE%\.wilds, plus an icon in the Start menu. No admin rights, no change to your
# agent apps. To take it all away again: & "$HOME\.wilds\bin\wilds.cmd" uninstall
#
#   $env:WILDS_NO_OPEN = 1        don't open it at the end
#   $env:WILDS_VERSION = 'v1'     a certain version instead of the newest

& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'
  $place = if ($env:WILDS_HOME) { $env:WILDS_HOME } else { Join-Path $HOME '.wilds' }
  $file = 'wilds-windows-x64.zip'
  $releases = 'https://github.com/nuance-dev/wilds/releases'
  $from = if ($env:WILDS_FROM) { $env:WILDS_FROM } elseif ($env:WILDS_VERSION) { "$releases/download/$env:WILDS_VERSION" } else { "$releases/latest/download" }

  $work = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid())
  New-Item -ItemType Directory $work | Out-Null
  try {
    Write-Host 'Getting Wilds'
    foreach ($name in $file, "$file.sha256") {
      if ($from -like 'http*') {
        [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
        Invoke-WebRequest "$from/$name" -OutFile (Join-Path $work $name) -UseBasicParsing
      } else { Copy-Item (Join-Path $from $name) $work }
    }
    $sum = (Get-FileHash (Join-Path $work $file) -Algorithm SHA256).Hash
    if ($sum -ne ((Get-Content (Join-Path $work "$file.sha256")) -split ' ')[0]) { throw 'The download is damaged, so nothing was installed.' }
    Expand-Archive (Join-Path $work $file) $work -Force
    $new = Join-Path $work 'wilds'
    & (Join-Path $new 'wilds.exe') --version | Out-Null
    if ($LASTEXITCODE) { throw "Wilds can't run on this computer." }

    New-Item -ItemType Directory -Force $place | Out-Null
    $app = Join-Path $place 'app'
    if (Test-Path (Join-Path $app 'wilds.exe')) { & (Join-Path $app 'wilds.exe') quit | Out-Null }
    # A program that is still closing holds on to its file for a moment.
    for ($try = 0; (Test-Path $app) -and $try -lt 20; $try++) {
      try { Remove-Item $app -Recurse -Force } catch { Start-Sleep -Milliseconds 300 }
    }
    if (Test-Path $app) { throw 'Close Wilds and any agent that uses it, then try again.' }
    Move-Item $new $app
  } finally { Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue }

  & (Join-Path $app 'wilds.exe') icons
  $shown = if ($place.StartsWith("$HOME\")) { '~' + $place.Substring($HOME.Length) } else { $place }
  Write-Host "Installed. Open it from the Start menu, or with: $shown\bin\wilds.cmd"
  if (-not $env:WILDS_NO_OPEN) { & (Join-Path $app 'wilds.exe') open }
}
