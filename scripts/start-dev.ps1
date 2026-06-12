$root = Split-Path -Parent $PSScriptRoot

Start-Process powershell -ArgumentList '-NoExit', '-Command', "`$env:APP_WECHAT_PAY_DEMO_MODE='true'; Set-Location '$root\server'; .\mvnw.cmd spring-boot:run"
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root'; npm run start:client"
