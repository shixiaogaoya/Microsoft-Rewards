const puppeteer = require('puppeteer');
const logger = require('../utils/logger');
const config = require('../config/config');
const CookieManager = require('../utils/CookieManager');

class BrowserManager {
    constructor() {
        this.browser = null;
        this.page = null;
        this.isLoggedIn = false;
        this.cookieManager = new CookieManager();
    }

    async initialize() {
        try {
            logger.info('🚀 启动浏览器...');
            
            this.browser = await puppeteer.launch({
                headless: config.HEADLESS,
                defaultViewport: { width: 1366, height: 768 },
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-accelerated-2d-canvas',
                    '--no-first-run',
                    '--no-zygote',
                    '--disable-gpu',
                    '--disable-web-security',
                    '--disable-features=VizDisplayCompositor'
                ]
            });

            this.page = await this.browser.newPage();
            
            // 设置用户代理
            await this.page.setUserAgent(config.USER_AGENT);
            
            // 设置视口
            await this.page.setViewport({ width: 1366, height: 768 });

            logger.info('✅ 浏览器初始化完成');
            return true;
            
        } catch (error) {
            logger.failure('浏览器初始化失败', error);
            throw error;
        }
    }

    async login() {
        try {
            logger.info('🔐 执行登录流程...');
            
            // 首先尝试加载已保存的Cookie
            const hasCookies = await this.cookieManager.hasCookies();
            if (hasCookies) {
                logger.info('🍪 发现已保存的Cookie，尝试自动登录...');
                await this.cookieManager.loadCookies(this.page);
            }
            
            // 访问微软Rewards页面
            logger.info('🔐 访问微软Rewards页面...');
            await this.page.goto(config.URLS.REWARDS_HOME, { 
                waitUntil: 'networkidle2',
                timeout: 30000 
            });
            
            // 等待页面加载
            await this.delay(3000);
            
            // 验证登录状态
            const isLoggedIn = await this.verifyLoginStatus();
            if (isLoggedIn) {
                logger.success('✅ 自动登录成功！');
                this.isLoggedIn = true;
                return true;
            }
            
            // 如果Cookie登录失败，提示用户手动登录
            if (hasCookies) {
                logger.warning('⚠️ Cookie已过期，需要重新登录');
                await this.cookieManager.clearCookies();
            }
            
            logger.info('🔐 需要手动登录验证');
            logger.info('📋 请按以下步骤操作：');
            logger.info('   1. 停止当前程序 (Ctrl+C)');
            logger.info('   2. 运行手动登录: npm run login');
            logger.info('   3. 完成登录后重新启动: npm start');
            
            throw new Error('需要手动登录。请先运行 "npm run login" 完成登录验证。');
            
        } catch (error) {
            logger.failure('登录失败', error);
            throw error;
        }
    }

    async verifyLoginStatus() {
        try {
            const currentUrl = this.page.url();
            logger.info(`📍 当前页面: ${currentUrl}`);
            
            // 如果在登录页面，说明未登录
            if (currentUrl.includes('login.live.com') || currentUrl.includes('oauth')) {
                return false;
            }

            // 如果在Rewards页面，检查是否有用户数据
            if (currentUrl.includes('rewards.bing.com')) {
                // 等待页面完全加载
                await this.delay(5000);
                
                // 查找积分信息作为登录验证
                const hasPoints = await this.page.evaluate(() => {
                    const elements = document.querySelectorAll('*');
                    for (let element of elements) {
                        const text = element.textContent || '';
                        // 查找包含数字且可能是积分的文本
                        if (/\d{1,3}(,\d{3})*/.test(text) && text.length < 20) {
                            const numbers = text.replace(/[^\d,]/g, '');
                            if (numbers.includes(',') || parseInt(numbers) > 100) {
                                return true;
                            }
                        }
                    }
                    return false;
                });

                return hasPoints;
            }

            return false;
        } catch (error) {
            logger.warning('验证登录状态失败', error);
            return false;
        }
    }

    async saveCookies() {
        try {
            await this.cookieManager.saveCookies(this.page);
            return true;
        } catch (error) {
            logger.error('保存Cookie失败', error);
            return false;
        }
    }

    async manualLogin() {
        try {
            logger.info('🔐 启动手动登录模式...');
            
            // 访问微软Rewards页面
            await this.page.goto(config.URLS.REWARDS_HOME, { 
                waitUntil: 'networkidle2',
                timeout: 30000 
            });

            logger.info('👀 浏览器窗口已打开，请手动完成以下步骤：');
            logger.info('   1. 输入您的微软邮箱和密码');
            logger.info('   2. 完成任何验证步骤（验证码、双重验证等）');
            logger.info('   3. 确保最终进入 rewards.bing.com 页面');
            logger.info('   4. 程序将自动检测登录完成状态...');

            // 等待用户完成登录，最多等待10分钟
            const maxWaitTime = 10 * 60 * 1000; // 10分钟
            const checkInterval = 3000; // 3秒检查一次
            let waitedTime = 0;

            while (waitedTime < maxWaitTime) {
                await this.delay(checkInterval);
                waitedTime += checkInterval;

                const isLoggedIn = await this.verifyLoginStatus();
                if (isLoggedIn) {
                    logger.success('🎉 手动登录成功！');
                    
                    // 保存Cookie
                    await this.saveCookies();
                    
                    this.isLoggedIn = true;
                    return true;
                }

                // 显示等待进度
                const remainingMinutes = Math.ceil((maxWaitTime - waitedTime) / 60000);
                if (waitedTime % 30000 === 0) { // 每30秒显示一次
                    logger.info(`⏳ 等待登录完成... (剩余 ${remainingMinutes} 分钟)`);
                }
            }

            throw new Error('手动登录超时，请重试');
            
        } catch (error) {
            logger.failure('手动登录失败', error);
            throw error;
        }
    }

    async getPage() {
        return this.page;
    }

    async close() {
        try {
            if (this.browser) {
                await this.browser.close();
                logger.info('🔒 浏览器已关闭');
            }
        } catch (error) {
            logger.warning('关闭浏览器时出错', error);
        }
    }

    async delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = BrowserManager;