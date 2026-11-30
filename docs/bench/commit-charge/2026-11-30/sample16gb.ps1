# Every 2 s: commit charge and limit, free RAM, page file size, the private memory of Ollama's
# model process and of ComfyUI, and ComfyUI's free VRAM. Runs until stopped.
param([string]$Out)
while ($true) {
  $os = Get-CimInstance Win32_OperatingSystem
  $pf = (Get-CimInstance Win32_PageFileUsage | Measure-Object AllocatedBaseSize -Sum).Sum
  $llama = (Get-Process llama-server -ErrorAction SilentlyContinue | Measure-Object PrivateMemorySize64 -Sum).Sum
  $comfy = (Get-CimInstance Win32_Process -Filter "Name='python.exe'" | Where-Object CommandLine -match 'main.py' | ForEach-Object { (Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue).PrivateMemorySize64 } | Measure-Object -Maximum).Maximum
  $vram = $null
  try { $vram = (Invoke-RestMethod -TimeoutSec 2 http://127.0.0.1:8188/system_stats).devices[0].vram_free } catch {}
  "{0} commit={1:N1}/{2:N1} ramfree={3:N1} pagefile={4:N1} llama={5:N1} comfy={6:N1} vramfree={7:N1}" -f (Get-Date -Format HH:mm:ss), (($os.TotalVirtualMemorySize - $os.FreeVirtualMemory) / 1MB), ($os.TotalVirtualMemorySize / 1MB), ($os.FreePhysicalMemory / 1MB), ($pf / 1KB), ($llama / 1GB), ($comfy / 1GB), ($vram / 1GB) | Add-Content -Path $Out
  Start-Sleep -Seconds 2
}
