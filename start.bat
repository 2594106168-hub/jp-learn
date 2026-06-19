@echo off
echo 🎌 にほんごラボ 启动中...
echo.
echo 请在下方输入你的 DeepSeek API Key (sk-开头) 然后回车:
set /p DEEPSEEK_KEY="API Key: "
echo.
echo 启动服务器...
node server.js
pause
