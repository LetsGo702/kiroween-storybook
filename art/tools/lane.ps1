# Run several Codex batches one after another: lane.ps1 -Batches a,b,c   (refs chosen per batch name)
param([string[]]$Batches)
$repo = 'C:\Users\Jaron\kiroween-storybook'
Set-Location $repo
$Batches = @($Batches | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
foreach ($b in $Batches) {
    $refs = 'docs\mockup_2.png,art\source\ref\R01_nib.png,art\processed\hw\cat.png'
    if ($b -like 'mini-*' -or $b -eq 'kiro') { $refs = 'art\refs\kiro\kiro_ghost_logo_and_mascots.webp,docs\mockup_2.png' }
    if ($b -eq 'plates') { $refs = 'art\refs\kiro\kiro_ghost_logo_and_mascots.webp,art\refs\kiro\kiroween_purple_tile.png,art\refs\kiro\kiroween_neon_banner.png,docs\mockup_2.png' }
    if ($b -eq 'bat') { $refs = 'art\processed\hw\bats.png,docs\mockup_2.png' }
    & "$repo\art\tools\gen.ps1" -Batch "art\prompts\chars_$b.txt" -Refs $refs
    "done $b $(Get-Date -Format HH:mm:ss)" | Add-Content "$repo\art\source\logs\lanes.log"
}
