$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
  Add-Type -AssemblyName System.Drawing
  [Console]::OutputEncoding = [Text.Encoding]::UTF8
  $source = Get-Content -Encoding UTF8 -Raw App.tsx
  $story = node -e "const {story,endings}=require('./src/story.ts'); process.stdout.write(JSON.stringify({story,endings}))" | ConvertFrom-Json
  if ($LASTEXITCODE -ne 0) { throw 'Hikâye okunamadı.' }

  function StyleValue($style, $property) {
    $match = [regex]::Match($source, "(?m)^  ${style}:\s*\{([^}]+)\}")
    $value = [regex]::Match($match.Groups[1].Value, "\b${property}:\s*(\d+)")
    if (!$value.Success) { throw "Stil değeri bulunamadı: $style.$property" }
    return [int]$value.Groups[1].Value
  }

  $width = 393
  $safeHeight = 852 - 59 - 34
  $top = StyleValue topButton minHeight
  if ((StyleValue countdown height) -gt $top) { throw 'Countdown overlaps the scene art.' }
  $pad = StyleValue gameDock paddingHorizontal
  $dock = $safeHeight - $top - (StyleValue gameDock paddingTop) - (StyleValue gameDock paddingBottom) - (StyleValue gameDock gap)
  $controls = StyleValue choiceList height
  $dialog = StyleValue dialogue height
  $art = $dock - $controls - $dialog
  if ($art -lt 350) { throw "Görsel alanı yetersiz: $art" }

  $buttonHeight = StyleValue choiceButton height
  $buttonGap = StyleValue choiceList gap
  $buttonWidth = $width - 2 * $pad
  $dialogWidth = $buttonWidth - 2 * (StyleValue dialogue paddingHorizontal) - 2 * (StyleValue dialogue borderWidth)
  $buttonPadding = 2 * (StyleValue button paddingHorizontal) + 2 * (StyleValue button borderWidth)
  $buttonTextHeight = $buttonHeight - 2 * (StyleValue choiceButton paddingVertical) - 2 * (StyleValue button borderWidth)
  $dialogTextHeight = $dialog - 2 * (StyleValue dialogue paddingVertical) - 2 * (StyleValue dialogue borderWidth) - (StyleValue dialogue gap) - 19

  $bitmap = [Drawing.Bitmap]::new(1, 1)
  $graphics = [Drawing.Graphics]::FromImage($bitmap)
  $format = [Drawing.StringFormat]::GenericTypographic
  try {
    foreach ($scale in @(1.0, 1.12)) {
      $dialogFont = [Drawing.Font]::new('Segoe UI', ((StyleValue gameCopy fontSize) * $scale), 'Regular', 'Pixel')
      $buttonFont = [Drawing.Font]::new('Segoe UI', ((StyleValue choiceText fontSize) * $scale), 'Bold', 'Pixel')
      $endingFont = [Drawing.Font]::new('Georgia', ((StyleValue endingCopy fontSize) * $scale), 'Regular', 'Pixel')
      try {
        function CheckText($id, $line, $font, $availableWidth, $availableHeight, $lineHeight) {
          if (!$line) { return }
          $characters = 0
          $rows = 0
          $measure = [Drawing.SizeF]::new($availableWidth - 4, 1000)
          [void]$graphics.MeasureString($line, $font, $measure, $format, [ref]$characters, [ref]$rows)
          if ($characters -ne $line.Length -or $rows * $lineHeight * $scale -gt $availableHeight) {
            throw "Metin sığmadı: $id ($rows satır, ölçek $scale) $line"
          }
        }
        foreach ($entry in $story.story.PSObject.Properties) {
          $node = $entry.Value
          CheckText $entry.Name ($node.text.Replace('{ad}', 'WWWWWWWWWWWWWWWWWW')) $dialogFont $dialogWidth $dialogTextHeight (StyleValue gameCopy lineHeight)
          $choices = @($node.choices | Where-Object { $_ })
          $isGrid = $entry.Name -eq 'search'
          $columns = if ($isGrid) { 2 } else { 1 }
          $rows = [Math]::Ceiling($choices.Count / $columns)
          if ($rows -gt 0 -and $rows * $buttonHeight + ($rows - 1) * $buttonGap -gt $controls) {
            throw "Seçenek grubu sığmadı: $($entry.Name)"
          }
          foreach ($choice in $choices) {
            $slotWidth = if ($isGrid) { [Math]::Floor(($buttonWidth - $buttonGap) / 2) } else { $buttonWidth }
            CheckText $entry.Name $choice.text $buttonFont ($slotWidth - $buttonPadding) $buttonTextHeight (StyleValue choiceText lineHeight)
          }
        }
        foreach ($entry in $story.endings.PSObject.Properties) {
          CheckText $entry.Name $entry.Value.text $endingFont ($width - 36) 130 (StyleValue endingCopy lineHeight)
        }
      } finally {
        $dialogFont.Dispose()
        $buttonFont.Dispose()
        $endingFont.Dispose()
      }
    }
  } finally {
    $format.Dispose()
    $graphics.Dispose()
    $bitmap.Dispose()
  }

  $sceneCount = @($story.story.PSObject.Properties).Count
  $endingCount = @($story.endings.PSObject.Properties).Count
  "iPhone 15 layout model (393 x 852): $sceneCount scenes and $endingCount endings. Art area: $art pt. Text fits at default and 1.12 scale."
} finally {
  Pop-Location
}
