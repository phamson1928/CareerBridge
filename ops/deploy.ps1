param (
    [string]$ServerIp = "47.131.72.190",
    [string]$Username = "ubuntu",
    [string]$KeyPath = "$env:USERPROFILE\Downloads\teamzonevn-ec2.pem",
    [string]$TargetDir = "~/CareerBridge/Backend"
)

Write-Host "================= DEPLOY CAREERBRIDGE BACKEND =================" -ForegroundColor Cyan

$ScriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Get-Location }
$ProjectRoot = Resolve-Path "$ScriptDir\.."
$BackendDir = "$ProjectRoot\Backend"

$SshArgs = @()
if (Test-Path $KeyPath) {
    $SshArgs += "-i", $KeyPath
}

Write-Host "[1/2] Copy Backend files to $TargetDir..." -ForegroundColor Yellow
$backendItems = @(
    "Dockerfile", "docker-compose.yml", ".dockerignore",
    "package.json", "package-lock.json",
    "tsconfig.json", "tsconfig.build.json", "nest-cli.json",
    "prisma.config.ts", "prisma", "src"
)
if (Test-Path "$BackendDir\.env") {
    $backendItems += ".env"
}

tar -cf - -C "$BackendDir" @backendItems | ssh @SshArgs "$Username@$ServerIp" "mkdir -p $TargetDir && tar -xf - -C $TargetDir"
if ($LASTEXITCODE -ne 0) { throw "Failed to upload backend files." }

Write-Host "[2/2] Build & restart Docker container..." -ForegroundColor Yellow
ssh @SshArgs "$Username@$ServerIp" "cd $TargetDir && docker compose up -d --build && docker image prune -f"
if ($LASTEXITCODE -ne 0) { throw "Docker build/start failed." }

Write-Host ""
Write-Host "========== DEPLOY HOAN TAT ==========" -ForegroundColor Green
Write-Host " Backend : https://careerbridge.47-131-72-190.sslip.io/api/v1" -ForegroundColor Green
