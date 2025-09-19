@echo off
echo 🚀 启动微软Rewards监控脚本
echo ================================

REM 检查Node.js是否安装
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 错误: 未检测到Node.js，请先安装Node.js
    pause
    exit /b 1
)

REM 检查是否存在.env文件
if not exist ".env" (
    echo ⚠️ 未找到.env配置文件
    echo 正在运行设置向导...
    node scripts/setup.js
    if %errorlevel% neq 0 (
        echo ❌ 设置失败
        pause
        exit /b 1
    )
)

REM 检查依赖是否安装
if not exist "node_modules" (
    echo 📦 安装依赖包...
    npm install
    if %errorlevel% neq 0 (
        echo ❌ 依赖安装失败
        pause
        exit /b 1
    )
)

REM 启动应用
echo 🎯 启动监控程序...
npm start

pause