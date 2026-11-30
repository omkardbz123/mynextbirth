@echo off
setlocal
title MyNextBirth
cd /d "%~dp0"

echo === MyNextBirth local launcher ===

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Install Node.js 22+ from https://nodejs.org and run this again.
  pause
  exit /b 1
)

if not exist ".env" (
  echo Creating .env from .env.example...
  copy /y ".env.example" ".env" >nul
)

if not exist "node_modules" (
  echo Installing dependencies - first run only, takes a few minutes...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

echo Applying database migrations...
call npx prisma migrate deploy
if errorlevel 1 (
  echo [ERROR] Migration failed. Check DATABASE_URL in .env and that PostgreSQL is running.
  pause
  exit /b 1
)

if not exist "node_modules\.mnb-seeded" (
  echo Seeding content - first run only...
  call npm run db:seed
  if errorlevel 1 (
    echo [ERROR] Seeding failed.
    pause
    exit /b 1
  )
  echo done> "node_modules\.mnb-seeded"
)

echo Starting dev server at http://localhost:3000 ...
start "" http://localhost:3000
call npm run dev
pause
