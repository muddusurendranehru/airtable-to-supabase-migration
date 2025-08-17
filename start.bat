@echo off
echo 🏥 Starting Healthcare Automation Server...
echo.

echo 📊 Starting Backend Server (Port 3022)...
start "Backend Server" cmd /k "npm start"

echo.
echo ⏳ Waiting 3 seconds for backend to start...
timeout /t 3 /nobreak > nul

echo.
echo 🎨 Starting React Dashboard (Port 3000)...
start "React Dashboard" cmd /k "cd client && npm start"

echo.
echo ✅ Both servers are starting...
echo.
echo 🌐 Access your application at:
echo    Backend API: http://localhost:3022
echo    React Dashboard: http://localhost:3000
echo    Health Check: http://localhost:3022/health
echo.
echo Press any key to close this window...
pause > nul
