@echo off
echo 📦 构建可执行文件
echo ==================

REM 检查依赖
if not exist "node_modules" (
    echo 📦 安装依赖包...
    npm install
)

REM 创建构建目录
if not exist "dist" mkdir dist

REM 构建可执行文件
echo 🔨 正在构建...
npm run build

if %errorlevel% equ 0 (
    echo ✅ 构建成功！
    echo 📁 可执行文件位置: dist/
    dir dist
) else (
    echo ❌ 构建失败
)

pause