# 微软Rewards肯德基消费券自动监控脚本

一个用于自动监控微软Rewards中国区100元肯德基消费券库存状态的Node.js脚本。当检测到库存恢复时，会自动尝试兑换。

> **最新更新**: 已支持Cookie持久化登录，手动登录一次后可自动维持登录状态！

## ⚠️ 免责声明

本脚本仅供学习和研究目的使用。使用本脚本时请遵守微软Rewards的使用条款和相关法律法规。作者不对使用本脚本造成的任何后果承担责任。

## 🚀 功能特性

- ✅ 每30分钟自动检查库存状态（使用node-cron定时任务）
- ✅ 实时监测库存变化并记录详细日志
- ✅ 库存恢复时自动触发兑换操作
- ✅ 智能重试机制和错误处理
- ✅ Cookie持久化登录系统
- ✅ 手动登录助手，一次登录长期有效
- ✅ 准确的积分检测（支持逗号分隔的数字格式）
- ✅ 模拟真实用户操作模式
- ✅ 详细的彩色控制台日志
- ✅ 支持Windows批处理脚本快速启动

## 📋 系统要求

- Node.js 16.0 或更高版本
- Windows 10/11 (推荐)
- 稳定的网络连接
- 有效的微软账户和足够的积分

## 🛠️ 安装步骤

### 1. 克隆项目
```bash
git clone <repository-url>
cd microsoft-rewards-monitor
```

### 2. 安装依赖
```bash
npm install
```

### 3. 配置环境变量
复制 `.env.example` 为 `.env` 并填入您的配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件：
```env
# 监控配置
CHECK_INTERVAL=30
MAX_RETRIES=3
RETRY_DELAY=5000

# 浏览器配置
HEADLESS=true
USER_AGENT=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36

# 目标商品配置
TARGET_PRODUCT_NAME=肯德基消费券
TARGET_PRODUCT_POINTS=100

# 日志配置
LOG_LEVEL=info
```

**注意**: 不再需要在.env中配置邮箱密码，改用Cookie登录方式！

## 🎯 使用方法

### 方式一：手动登录 + 自动监控（推荐）

1. **首次手动登录**
```bash
npm run login
```
这会打开浏览器，您需要手动完成登录和验证，登录成功后Cookie会自动保存。

2. **启动自动监控**
```bash
npm run dev
```
或使用Windows批处理脚本：
```bash
scripts/start.bat
```

### 方式二：直接启动（如果已有Cookie）
```bash
npm start
```

### 其他脚本
- `npm run setup` - 项目初始化设置
- `npm test` - 运行测试
- `scripts/build.bat` - Windows构建脚本

## 📊 配置说明

| 配置项 | 说明 | 默认值 |
|--------|------|--------|
| `CHECK_INTERVAL` | 检查间隔（分钟） | 30 |
| `MAX_RETRIES` | 最大重试次数 | 3 |
| `RETRY_DELAY` | 重试延迟（毫秒） | 5000 |
| `HEADLESS` | 无头模式运行 | true |
| `LOG_LEVEL` | 日志级别 | info |
| `TARGET_PRODUCT_NAME` | 目标商品名称 | 肯德基消费券 |
| `TARGET_PRODUCT_POINTS` | 目标商品积分 | 100 |
| `USER_AGENT` | 浏览器用户代理 | Chrome UA |

## 📝 日志说明

脚本会在控制台显示彩色日志，包含：

- 🎯 导航操作日志
- 🔍 库存检查状态
- 💰 积分信息显示
- ⏰ 下次检查时间
- ❌ 错误信息提示
- ✅ 成功操作确认

Cookie文件自动保存在 `cookies/rewards-cookies.json`

## 🔧 工作原理

1. **Cookie登录系统**
   - 首次手动登录并保存Cookie
   - 后续自动使用Cookie维持登录状态
   - 支持长期免登录使用

2. **定时监控机制**
   - 使用node-cron每30分钟执行检查
   - 每次检查都会刷新页面获取最新数据
   - 准确检测库存状态和积分余额

3. **智能兑换流程**
   - 检测到库存且积分充足时自动触发
   - 模拟真实用户点击操作
   - 处理各种确认对话框
   - 验证兑换结果并记录

4. **错误恢复机制**
   - 自动重试失败的操作
   - Cookie失效时提示重新登录
   - 网络异常时自动重连

## 🛡️ 安全特性

- 密码等敏感信息通过环境变量配置
- 模拟真实用户行为模式
- 合理的请求频率控制
- 详细的操作日志记录

## 🚨 注意事项

1. **账户安全**
   - 请使用强密码保护您的微软账户
   - 建议启用两步验证（可能需要手动处理）
   - 不要在公共环境中运行脚本

2. **使用限制**
   - 遵守微软Rewards使用条款
   - 避免过于频繁的请求
   - 不要同时运行多个实例

3. **技术限制**
   - 网页结构变化可能影响脚本运行
   - 需要定期更新选择器和逻辑
   - 依赖稳定的网络连接

## 🔍 故障排除

### 常见问题

1. **登录失败**
   - 检查邮箱和密码是否正确
   - 确认账户未被锁定
   - 检查是否需要处理验证码

2. **库存检测不准确**
   - 检查网页结构是否发生变化
   - 更新相关的CSS选择器
   - 查看截图文件确认页面状态

3. **兑换失败**
   - 确认积分余额充足
   - 检查商品是否真的有库存
   - 查看错误日志获取详细信息

### 调试模式

设置 `HEADLESS=false` 可以看到浏览器操作过程，便于调试。

## 📄 项目结构

```
microsoft-rewards-monitor/
├── src/
│   ├── config/
│   │   └── config.js          # 配置管理
│   ├── monitor/
│   │   ├── BrowserManager.js  # 浏览器管理（含Cookie系统）
│   │   ├── StockChecker.js    # 库存检查和积分检测
│   │   ├── RedeemHandler.js   # 兑换处理逻辑
│   │   └── RewardsMonitor.js  # 主监控类（cron定时任务）
│   ├── utils/
│   │   ├── CookieManager.js   # Cookie持久化管理
│   │   ├── logger.js          # 彩色日志工具
│   │   ├── helpers.js         # 辅助函数
│   │   └── notification.js    # 通知功能
│   └── index.js               # 程序入口
├── scripts/
│   ├── manual-login.js        # 手动登录助手
│   ├── setup.js              # 项目设置脚本
│   ├── start.bat             # Windows启动脚本
│   └── build.bat             # Windows构建脚本
├── cookies/                   # Cookie存储目录
├── .env.example              # 环境变量示例
├── package.json              # 项目配置
├── README.md                 # 主要说明文档
└── README-USAGE.md           # 详细使用说明
```

## 🤝 贡献

欢迎提交Issue和Pull Request来改进这个项目。

## 📜 许可证

MIT License - MIT 许可证（详见 LICENSE 文件）

---

**再次提醒：本脚本只是为了学习交流，请负责任地使用本脚本，遵守相关服务条款和法律法规。**
