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

$ppt = $null
$pres = $null

try {
  $ppt = New-Object -ComObject PowerPoint.Application
  # 32 = ppSaveAsPDF
  # msoTrue = -1, msoFalse = 0
  $pres = $ppt.Presentations.Open($resolvedInput, -1, 0, 0)
  $pres.SaveAs($resolvedOutput, 32)
  $pres.Close()
  $pres = $null
  $ppt.Quit()
  $ppt = $null

  if (Test-Path $resolvedOutput) {
    Write-Host "SUCCESS: PDF generated successfully"
    exit 0
  } else {
    Write-Error "PDF export did not produce an output file"
    exit 2
  }
} catch {
  Write-Error "PowerPoint conversion error: $_"
  exit 3
} finally {
  if ($pres -ne $null) {
    try { $pres.Close() } catch {}
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($pres) | Out-Null
  }
  if ($ppt -ne $null) {
    try { $ppt.Quit() } catch {}
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($ppt) | Out-Null
  }
  [System.GC]::Collect()
  [System.GC]::WaitForPendingFinalizers()
}

