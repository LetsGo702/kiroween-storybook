# Run one Codex image batch: gen.ps1 -Batch <prompts/name.txt> -Refs a.png,b.png
param([string]$Batch, [string[]]$Refs = @())
$ErrorActionPreference = 'Continue'
$OutputEncoding = [Text.UTF8Encoding]::new($false)
$repo = 'C:\Users\Jaron\kiroween-storybook'
Set-Location $repo
$codex = 'C:\Users\Jaron\AppData\Local\OpenAI\Codex\bin\22cfb1d302613eae\codex.exe'
$style = Get-Content "$repo\art\prompts\style.txt" -Raw
$items = Get-Content "$repo\$Batch" -Raw
$prompt = @"
Use your built-in image_gen tool (imagegen skill, built-in mode, no API key, no scripts). Generate EACH item below with its own separate image_gen call (one image per item, never a sprite sheet or combined image). After each generation, copy the produced PNG from your generated_images folder to the exact repo path given after the arrow (create folders as needed; overwrite if it exists). Do not edit or create any other files. The attached images are style/continuity references: match their ink, watercolour and paper look, and keep the character Nib and the house on-model with the reference sheets when attached.
For each item, the prompt you send to image_gen must be the SHARED STYLE text plus the item's own brief. Item format: ID -> path | brief.

$style

ITEMS:
$items

When finished, print one line per item: path and OK or FAILED.
"@
$Refs = @($Refs | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
$args2 = @('exec', '--skip-git-repo-check', '-s', 'workspace-write')
foreach ($r in $Refs) { $args2 += @('-i', $r) }
$args2 += '-'
$log = "$repo\art\source\logs\" + [IO.Path]::GetFileNameWithoutExtension($Batch) + '_' + (Get-Date -Format 'HHmmss') + '.log'
New-Item -ItemType Directory -Force (Split-Path $log) | Out-Null
$prompt | & $codex @args2 *> $log
"exit $LASTEXITCODE log $log"

