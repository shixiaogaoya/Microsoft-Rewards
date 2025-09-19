# 微软Rewards监控脚本 - 使用指南

> **重要更新**: 现已支持Cookie持久化登录系统，更安全、更便捷！

## 🚀 快速开始

### 第一次使用

1. **安装依赖**
   ```bash
   npm install
   ```

2. **配置环境变量**
   ```bash
   # 复制环境变量模板
   cp .env.example .env
   
   # 编辑 .env 文件（无需配置邮箱密码）
   notepad .env  # Windows
   nano .env     # Linux/Mac
   ```

3. **手动登录获取Cookie**（首次必须）
   ```bash
   npm run login
   ```
   
   这个命令会：
   - 打开浏览器窗口
   - 让您手动完成登录和所有验证步骤
   - 自动保存Cookie到 `cookies/rewards-cookies.json`
   - 为后续自动运行建立认证基础

4. **启动自动监控**
   ```bash
   npm run dev   # 开发模式（推荐，有详细日志）
   npm start     # 生产模式
   ```

## 🍪 Cookie登录系统

### 工作原理

新版本采用Cookie持久化登录，具有以下优势：

- ✅ **更安全**: 无需在配置文件中保存密码
- ✅ **更便捷**: 手动登录一次，长期有效
- ✅ **更稳定**: 避免自动登录时的验证问题
- ✅ **更可靠**: 支持各种复杂的验证方式

### Cookie管理

```bash
# 首次登录或Cookie失效时
npm run login

# 查看Cookie文件
cat cookies/rewards-cookies.json

# 删除Cookie（需要重新登录）
rm cookies/rewards-cookies.json
```

## 🔐 关于登录验证

### 为什么需要手动登录？

微软账户通常启用了多种安全验证：
- 📱 双重验证（2FA）
- 📧 邮箱验证码
- 🔐 Microsoft Authenticator
- ❓ 安全问题
- 🖼️ 图片验证码
- 🛡️ 设备信任验证

### 手动登录流程

1. **运行登录助手**
   ```bash
   npm run login
   ```

2. **在浏览器中完成验证**
   - 输入邮箱和密码
   - 完成双重验证（如果启用）
   - 处理任何安全提示
   - 确保最终进入 rewards.bing.com

3. **程序自动保存Cookie**
   - 程序会自动检测登录成功
   - 保存Cookie供后续自动使用
   - 显示"Cookie保存成功"提示

## 🛠️ 配置说明

### .env 文件配置

```env
# 监控配置
CHECK_INTERVAL=30          # 检查间隔（分钟）
MAX_RETRIES=3             # 最大重试次数
RETRY_DELAY=5000          # 重试延迟（毫秒）

# 浏览器配置
HEADLESS=true             # 无头模式（true/false）
USER_AGENT=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36

# 目标商品配置
TARGET_PRODUCT_NAME=肯德基消费券
TARGET_PRODUCT_POINTS=100

# 日志配置
LOG_LEVEL=info            # 日志级别
```

### 重要变化

- ❌ **不再需要**: `MS_EMAIL` 和 `MS_PASSWORD`
- ✅ **新增功能**: Cookie持久化登录
- ✅ **更安全**: 敏感信息不保存在配置文件中

### 重要配置项说明

- **HEADLESS**: 
  - `false`: 显示浏览器窗口（推荐首次使用）
  - `true`: 后台运行（适合长期监控）

- **CHECK_INTERVAL**: 
  - 建议设置为30分钟以上
  - 避免过于频繁的请求

## 📊 运行模式

### 1. 手动登录模式
```bash
npm run login
```
- 用于首次设置和Cookie获取
- 处理复杂的登录验证
- 建立持久化认证状态

### 2. 自动监控模式
```bash
npm start
```
- 用于日常监控
- 使用保存的Cookie自动登录
- 每30分钟自动检查库存

### 3. 开发调试模式
```bash
npm run dev
```
- 支持代码热重载
- 详细的彩色日志输出
- 适合开发和调试

### 4. Windows批处理脚本
```bash
# 快速启动
scripts/start.bat

# 项目构建
scripts/build.bat
```

## ⏰ 监控机制详解

### 定时检查系统

使用 `node-cron` 实现精确的30分钟间隔检查：

```
每30分钟执行流程：
1. 🔄 刷新页面获取最新数据
2. 🎯 导航到肯德基消费券页面
3. 💰 检测当前积分余额
4. 📊 检查库存状态
5. ⏰ 计算下次检查时间
```

### 日志输出示例

```
[13:09:17] 🎯 导航到肯德基消费券页面...
[13:09:17] 🔍 检查库存状态...
[13:09:25] 🔍 正在查找积分信息...
[13:09:25] ✅ 找到积分: 17,925
[13:09:25] 📊 库存状态: 无库存
[13:09:25] ⏰ 下次检查时间: 13:39:25
```

## 🚨 常见问题

### Q: Cookie失效了怎么办？
A: 运行 `npm run login` 重新手动登录即可。Cookie通常可保持数周到数月有效。

### Q: 积分显示为0或不准确？
A: 
1. 检查是否在正确的页面（rewards.bing.com）
2. 确认Cookie是否有效
3. 手动访问页面验证实际积分

### Q: 程序运行时出现超时错误？
A: 
1. 检查网络连接
2. 确认微软服务是否正常
3. 尝试重新运行 `npm run login`

### Q: 如何知道程序是否正常运行？
A: 
1. 查看终端彩色日志输出
2. 观察每30分钟的检查记录
3. 确认积分和库存状态显示正常

### Q: 程序会自动兑换吗？
A: 是的，当检测到库存且积分充足时，程序会自动尝试兑换。

### Q: 可以同时运行多个实例吗？
A: 不建议，可能导致账户异常或被限制。

## 📝 文件结构

### Cookie文件
- `cookies/rewards-cookies.json` - 保存的登录Cookie

### 日志输出
- 控制台彩色日志 - 实时状态显示
- 详细的操作记录和时间戳

### 配置文件
- `.env` - 环境变量配置
- `.env.example` - 配置模板

## ⚠️ 注意事项

1. **首次使用必须手动登录获取Cookie**
2. **保持网络连接稳定**
3. **不要同时运行多个实例**
4. **定期检查Cookie有效性**
5. **遵守微软服务条款**
6. **Cookie文件包含敏感信息，请妥善保管**

## 🎯 最佳实践

### 首次设置流程
```bash
# 1. 安装和配置
npm install
cp .env.example .env

# 2. 手动登录获取Cookie
npm run login

# 3. 测试运行
npm run dev

# 4. 正式监控
npm start
```

### 日常使用流程
```bash
# 直接启动监控（如果Cookie有效）
npm run dev

# 或使用Windows脚本
scripts/start.bat
```

### 遇到问题时
```bash
# 重新获取Cookie
npm run login

# 检查配置
cat .env

# 查看Cookie状态
cat cookies/rewards-cookies.json
```

## 🔐 安全建议

### Cookie安全
- Cookie文件仅本地存储，不要分享
- 定期重新登录更新Cookie
- 不要在公共设备上保存Cookie

### 账户安全
- 启用微软账户两步验证
- 使用强密码
- 定期检查账户活动记录

### 系统安全
- 保持Node.js和依赖包更新
- 使用安全的网络环境
- 定期备份重要配置

## 🆕 版本特性

### Cookie登录系统优势
- ✅ 无需保存密码到配置文件
- ✅ 支持所有类型的验证方式
- ✅ 长期有效，减少重复登录
- ✅ 更好的安全性和稳定性

### 改进的监控机制
- ✅ 精确的30分钟定时检查
- ✅ 每次刷新页面获取最新数据
- ✅ 改进的积分检测算法
- ✅ 彩色控制台日志输出

---

**重要提醒**: 
1. 首次使用请务必运行 `npm run login` 完成Cookie获取
2. Cookie通常可保持较长时间有效，无需频繁重新登录
3. 本脚本只是为了学习交流，请负责任地使用本脚本，遵守相关服务条款和法律法规。