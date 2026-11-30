Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$RootDir = "D:\AEON"
$VenvPython = Join-Path $RootDir ".venv\Scripts\python.exe"
$FrontendDir = Join-Path $RootDir "frontend"

$BackendCmd = "Set-Location '$RootDir'; & '$VenvPython' -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload"
$FrontendCmd = "Set-Location '$FrontendDir'; npm run dev"

Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "RemoteSigned", "-Command", $BackendCmd
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "RemoteSigned", "-Command", $FrontendCmd

Write-Host "Started AEON backend (http://127.0.0.1:8000) and frontend (http://localhost:3000)."
