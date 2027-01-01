@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"

if not exist ".env" (
    echo [WARN] .env file not found. Copy .env.example to .env and configure your secrets first.
    if exist ".env.example" (
        echo        Example: copy .env.example .env
    )
    pause
    exit /b 1
)

echo Loading environment variables from .env...
for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
    set "line=%%A"
    if not "!line!"=="" if not "!line:~0,1!"=="#" (
        set "%%A=%%B"
    )
)

if not defined JAVA_HOME (
    if exist "C:\Program Files\Java\jdk-25.0.2" (
        set "JAVA_HOME=C:\Program Files\Java\jdk-25.0.2"
    )
)

if defined JAVA_HOME (
    set "PATH=%JAVA_HOME%\bin;%PATH%"
)

if not exist "frontend\node_modules" (
    echo Installing frontend dependencies...
    pushd frontend
    call npm install
    if errorlevel 1 (
        popd
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
    popd
)

echo Starting ReadyNestCorp Backend (Spring Boot)...
start "ReadyNestCorp Backend" cmd /k "cd /d "%~dp0backend" && .\mvnw.cmd spring-boot:run"

echo Starting ReadyNestCorp Frontend (Vite)...
start "ReadyNestCorp Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo ReadyNestCorp is starting!
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:8080/api/health
echo.
pause

