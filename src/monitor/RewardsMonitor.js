const puppeteer = require('puppeteer');
const cron = require('node-cron');
const logger = require('../utils/logger');
const config = require('../config/config');
const BrowserManager = require('./BrowserManager');
const StockChecker = require('./StockChecker');
const RedeemHandler = require('./RedeemHandler');

class RewardsMonitor {
    constructor() {
        this.browserManager = new BrowserManager();
        this.stockChecker = new StockChecker();
        this.redeemHandler = new RedeemHandler();
        this.isRunning = false;
        this.lastCheckTime = null;
        this.consecutiveFailures = 0;
    }

    async start() {
        try {
            logger.info('🔧 初始化浏览器管理器...');
            await this.browserManager.initialize();
            
            logger.info('🔐 执行登录流程...');
            const loginSuccess = await this.browserManager.login();
            
            if (!loginSuccess) {
                throw new Error('登录失败，无法继续监控');
            }
            
            logger.info('✅ 登录成功，准备开始监控...');
            
            logger.info('⏰ 启动定时监控任务...');
            this.scheduleMonitoring();
            
            // 立即执行一次检查
            logger.info('🔍 执行首次库存检查...');
            await this.performCheck();
            
        } catch (error) {
            logger.error('❌ 监控启动失败:', error);
            throw error;
        }
    }

    scheduleMonitoring() {
        const cronExpression = `*/${config.CHECK_INTERVAL} * * * *`;
        
        cron.schedule(cronExpression, async () => {
            if (this.isRunning) {
                logger.warning('上一次检查仍在进行中，跳过本次检查');
                return;
            }
            
            await this.performCheck();
        });
        
        logger.success(`定时任务已启动，每${config.CHECK_INTERVAL}分钟检查一次`);
    }

    async performCheck() {
        this.isRunning = true;
        this.lastCheckTime = new Date();
        
        try {
            logger.info(`🔍 开始第${this.getCheckCount()}次库存检查...`);
            
            // 确保页面可用
            if (!this.browserManager.page) {
                throw new Error('浏览器页面不可用');
            }
            
            // 检查当前页面状态
            const currentUrl = this.browserManager.page.url();
            logger.info(`📍 当前页面: ${currentUrl}`);
            
            // 如果不在Rewards页面，先导航过去
            if (!currentUrl.includes('rewards.bing.com')) {
                logger.info('🔄 导航到Rewards主页...');
                await this.browserManager.page.goto(config.URLS.REWARDS_HOME, { 
                    waitUntil: 'networkidle2',
                    timeout: 30000 
                });
                await this.delay(2000);
            }
            
            // 检查库存状态
            logger.info('🎯 导航到肯德基消费券页面...');
            const stockStatus = await this.stockChecker.checkStock(
                this.browserManager.page
            );
            
            logger.info(`📊 库存状态: ${stockStatus.available ? '有库存' : '无库存'}`);
            logger.info(`💰 当前积分: ${stockStatus.currentPoints}`);
            
            if (stockStatus.available && stockStatus.currentPoints >= config.TARGET_PRODUCT_POINTS) {
                logger.success('🎉 检测到库存恢复且积分充足，开始自动兑换！');
                
                const redeemResult = await this.redeemHandler.attemptRedeem(
                    this.browserManager.page
                );
                
                if (redeemResult.success) {
                    logger.success('🎊 兑换成功！');
                    await this.sendNotification('兑换成功', '肯德基消费券兑换成功！');
                } else {
                    logger.failure('兑换失败', redeemResult.error);
                }
            } else if (stockStatus.available) {
                logger.warning('库存可用但积分不足');
            }
            
            this.consecutiveFailures = 0;
            
        } catch (error) {
            this.consecutiveFailures++;
            logger.failure(`检查失败 (连续失败${this.consecutiveFailures}次)`, error);
            
            if (this.consecutiveFailures >= config.MAX_RETRIES) {
                logger.failure('连续失败次数过多，重启浏览器...');
                await this.browserManager.restart();
                this.consecutiveFailures = 0;
            }
        } finally {
            this.isRunning = false;
            logger.info(`⏱️ 检查完成，下次检查时间: ${this.getNextCheckTime()}`);
        }
    }

    async sendNotification(title, message) {
        // 这里可以集成邮件、微信、钉钉等通知方式
        logger.info(`📢 通知: ${title} - ${message}`);
    }

    getCheckCount() {
        // 简单的检查计数器
        if (!this._checkCount) this._checkCount = 0;
        return ++this._checkCount;
    }

    getNextCheckTime() {
        const next = new Date();
        next.setMinutes(next.getMinutes() + config.CHECK_INTERVAL);
        return next.toLocaleString('zh-CN');
    }

    async delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async stop() {
        logger.info('🛑 停止监控...');
        await this.browserManager.close();
        logger.info('✅ 监控已停止');
    }
}

module.exports = RewardsMonitor;