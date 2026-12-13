param(
  [Parameter(Mandatory=$true)][string]$InputPath,
  [Parameter(Mandatory=$true)][string]$OutputPath
)

$resolvedInput = [System.IO.Path]::GetFullPath($InputPath)
$resolvedOutput = [System.IO.Path]::GetFullPath($OutputPath)

if (-not (Test-Path $resolvedInput)) {
  Write-Error "Input file not found: $resolvedInput"
  exit 1
}

$word = $null
$doc = $null

try {
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $word.DisplayAlerts = 0

  $doc = $word.Documents.Open($resolvedInput)
  # 17 = wdFormatPDF
  $doc.SaveAs([ref]$resolvedOutput, [ref]17)
  $doc.Close([ref]0)
  $doc = $null
  $word.Quit([ref]0)
  $word = $null

  if (Test-Path $resolvedOutput) {
    Write-Host "SUCCESS: PDF generated successfully"
    exit 0
  } else {
    Write-Error "PDF export did not produce an output file"
    exit 2
  }
} catch {
  Write-Error "Word conversion error: $_"
  exit 3
} finally {
  if ($doc -ne $null) {
    try { $doc.Close([ref]0) } catch {}
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($doc) | Out-Null
  }
  if ($word -ne $null) {
    try { $word.Quit([ref]0) } catch {}
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
  }
  [System.GC]::Collect()
  [System.GC]::WaitForPendingFinalizers()
}
