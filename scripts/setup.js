#!/usr/bin/env node

const fs = require('fs').promises;
const path = require('path');
const readline = require('readline');

class SetupWizard {
    constructor() {
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
        this.config = {};
    }

    async run() {
        console.log('🚀 微软Rewards监控脚本设置向导');
        console.log('=====================================\n');

        try {
            await this.collectUserInput();
            await this.createDirectories();
            await this.createEnvFile();
            await this.showCompletionMessage();
        } catch (error) {
            console.error('❌ 设置过程中出现错误:', error.message);
            process.exit(1);
        } finally {
            this.rl.close();
        }
    }

    async collectUserInput() {
        console.log('📝 请输入以下配置信息:\n');

        // 微软账户信息
        this.config.MS_EMAIL = await this.question('微软账户邮箱: ');
        this.config.MS_PASSWORD = await this.question('微软账户密码: ', true);

        // 监控配置
        const interval = await this.question('检查间隔（分钟，默认30）: ');
        this.config.CHECK_INTERVAL = interval || '30';

        const retries = await this.question('最大重试次数（默认3）: ');
        this.config.MAX_RETRIES = retries || '3';

        // 浏览器配置
        const headless = await this.question('是否使用无头模式？(y/n，默认y): ');
        this.config.HEADLESS = (headless.toLowerCase() !== 'n').toString();

        // 日志配置
        const logLevel = await this.question('日志级别（info/debug/warn/error，默认info）: ');
        this.config.LOG_LEVEL = logLevel || 'info';

        console.log('\n✅ 配置信息收集完成！');
    }

    async createDirectories() {
        console.log('📁 创建必要目录...');
        
        const directories = ['logs', 'screenshots'];
        
        for (const dir of directories) {
            try {
                await fs.access(dir);
                console.log(`  ✓ 目录 ${dir} 已存在`);
            } catch (error) {
                await fs.mkdir(dir, { recursive: true });
                console.log(`  ✓ 创建目录 ${dir}`);
            }
        }
    }

    async createEnvFile() {
        console.log('⚙️ 创建环境配置文件...');
        
        const envContent = `# 微软账户配置
MS_EMAIL=${this.config.MS_EMAIL}
MS_PASSWORD=${this.config.MS_PASSWORD}

# 监控配置
CHECK_INTERVAL=${this.config.CHECK_INTERVAL}
MAX_RETRIES=${this.config.MAX_RETRIES}
RETRY_DELAY=5000

# 日志配置
LOG_LEVEL=${this.config.LOG_LEVEL}
LOG_FILE=logs/rewards-monitor.log

# 浏览器配置
HEADLESS=${this.config.HEADLESS}
USER_AGENT=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36

# 目标商品配置
TARGET_PRODUCT_NAME=肯德基消费券
TARGET_PRODUCT_POINTS=100

# 通知配置（可选）
EMAIL_ENABLED=false
WECHAT_ENABLED=false
`;

        await fs.writeFile('.env', envContent);
        console.log('  ✓ .env 文件创建完成');
    }

    async showCompletionMessage() {
        console.log('\n🎉 设置完成！');
        console.log('=====================================');
        console.log('');
        console.log('📋 下一步操作:');
        console.log('1. 运行 npm install 安装依赖');
        console.log('2. 运行 npm start 启动监控');
        console.log('3. 或运行 npm run dev 以开发模式启动');
        console.log('');
        console.log('📖 更多信息请查看 README.md');
        console.log('');
        console.log('⚠️  重要提醒:');
        console.log('- 请确保您的微软账户信息正确');
        console.log('- 首次运行可能需要处理登录验证');
        console.log('- 请遵守微软Rewards使用条款');
        console.log('');
    }

    question(prompt, isPassword = false) {
        return new Promise((resolve) => {
            if (isPassword) {
                // 隐藏密码输入
                this.rl.question(prompt, (answer) => {
                    resolve(answer);
                });
                this.rl.stdoutMuted = true;
                this.rl._writeToOutput = function _writeToOutput(stringToWrite) {
                    if (this.stdoutMuted) {
                        this.output.write('*');
                    } else {
                        this.output.write(stringToWrite);
                    }
                };
            } else {
                this.rl.question(prompt, resolve);
            }
        });
    }
}

// 运行设置向导
const wizard = new SetupWizard();
wizard.run();