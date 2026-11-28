# SCMTS POS System - Build & Packaging Script
# This script builds the React frontend, packages the Node/SQLite backend, 
# updates the Setup release folder, and compiles the installer using NSIS.

$ErrorActionPreference = "Stop"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Starting SCMTS POS Build & Packaging" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# 1. Build Frontend
Write-Host "`n[1/4] Building Frontend..." -ForegroundColor Yellow
Push-Location frontend
Write-Host "Running npm run build in frontend folder..."
npm run build
Pop-Location

# Copy frontend build to Setup release
Write-Host "Copying frontend build files to Setup release folder..."
$frontendDest = "Setup exe\release\public"
if (Test-Path $frontendDest) {
    Remove-Item -Recurse -Force $frontendDest
}
New-Item -ItemType Directory -Path $frontendDest -Force | Out-Null
Copy-Item -Path "frontend\dist\*" -Destination $frontendDest -Recurse -Force


# 2. Build Backend
Write-Host "`n[2/4] Packaging Backend..." -ForegroundColor Yellow
Push-Location backend
Write-Host "Running npm run pack in backend folder..."
npm run pack
Pop-Location

# Copy backend executable to Setup release
Write-Host "Copying backend executable to Setup release folder..."
Copy-Item -Path "backend\dist\scmts-backend.exe" -Destination "Setup exe\release\scmts-backend.exe" -Force

# 3. Verify files in release
Write-Host "`n[3/4] Verifying release folder contents..." -ForegroundColor Yellow
$requiredFiles = @(
    "Setup exe\release\scmts-backend.exe",
    "Setup exe\release\Launch SCMTS POS.vbs",
    "Setup exe\release\loading.html",
    "Setup exe\release\app_icon.ico",
    "Setup exe\release\.env"
)
foreach ($file in $requiredFiles) {
    if (-not (Test-Path $file)) {
        Write-Warning "Missing expected file in release: $file"
    } else {
        Write-Host " Verified: $file" -ForegroundColor Green
    }
}

# 4. Compile Installer using NSIS
Write-Host "`n[4/4] Compiling NSIS Installer..." -ForegroundColor Yellow
$nsisPath = "C:\Program Files (x86)\NSIS\makensis.exe"
if (-not (Test-Path $nsisPath)) {
    Write-Error "NSIS Compiler (makensis.exe) not found at $nsisPath. Please install NSIS."
}

Write-Host "Running makensis on installer.nsi..."
& $nsisPath "Setup exe\installer.nsi"

Write-Host "`n==========================================" -ForegroundColor Green
Write-Host " SUCCESS! SCMTS_POS_Installer.exe built." -ForegroundColor Green
Write-Host " Installer Location: Setup exe\SCMTS_POS_Installer.exe" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
