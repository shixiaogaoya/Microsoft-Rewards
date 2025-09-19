#!/usr/bin/env node

const BrowserManager = require('../src/monitor/BrowserManager');
const StockChecker = require('../src/monitor/StockChecker');
const logger = require('../src/utils/logger');
const config = require('../src/config/config');

class TestRunner {
    constructor() {
        this.browserManager = new BrowserManager();
        this.stockChecker = new StockChecker();
    }

    async runTests() {
        console.log('🧪 开始运行测试...\n');

        try {
            await this.testBrowserInitialization();
            await this.testLogin();
            await this.testStockCheck();
            await this.testCleanup();
            
            console.log('\n✅ 所有测试通过！');
        } catch (error) {
            console.error('\n❌ 测试失败:', error.message);
            process.exit(1);
        }
    }

    async testBrowserInitialization() {
        console.log('🔧 测试浏览器初始化...');
        
        try {
            await this.browserManager.initialize();
            console.log('  ✓ 浏览器初始化成功');
        } catch (error) {
            throw new Error(`浏览器初始化失败: ${error.message}`);
        }
    }

    async testLogin() {
        console.log('🔐 测试登录功能...');
        
        try {
            await this.browserManager.login();
            console.log('  ✓ 登录成功');
            
            const isLoggedIn = await this.browserManager.checkLoginStatus();
            if (isLoggedIn) {
                console.log('  ✓ 登录状态验证成功');
            } else {
                throw new Error('登录状态验证失败');
            }
        } catch (error) {
            throw new Error(`登录测试失败: ${error.message}`);
        }
    }

    async testStockCheck() {
        console.log('📊 测试库存检查功能...');
        
        try {
            const stockStatus = await this.stockChecker.checkStock(this.browserManager.page);
            
            console.log('  ✓ 库存检查完成');
            console.log(`    - 库存状态: ${stockStatus.available ? '有库存' : '无库存'}`);
            console.log(`    - 当前积分: ${stockStatus.currentPoints}`);
            console.log(`    - 所需积分: ${stockStatus.requiredPoints}`);
            console.log(`    - 商品名称: ${stockStatus.productName}`);
            
        } catch (error) {
            throw new Error(`库存检查测试失败: ${error.message}`);
        }
    }

    async testCleanup() {
        console.log('🧹 清理测试环境...');
        
        try {
            await this.browserManager.close();
            console.log('  ✓ 浏览器已关闭');
        } catch (error) {
            console.log('  ⚠️ 清理过程中出现警告:', error.message);
        }
    }
}

// 检查配置
function checkConfiguration() {
    console.log('⚙️ 检查配置...');
    
    if (!config.MS_EMAIL || !config.MS_PASSWORD) {
        console.error('❌ 请先配置微软账户信息');
        console.log('提示: 运行 node scripts/setup.js 进行配置');
        process.exit(1);
    }
    
    console.log('  ✓ 配置检查通过\n');
}

// 主函数
async function main() {
    try {
        checkConfiguration();
        
        const testRunner = new TestRunner();
        await testRunner.runTests();
        
    } catch (error) {
        console.error('测试运行失败:', error);
        process.exit(1);
    }
}

// 运行测试
if (require.main === module) {
    main();
}