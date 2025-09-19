const RewardsMonitor = require('./monitor/RewardsMonitor');
const logger = require('./utils/logger');
const config = require('./config/config');

async function main() {
    try {
        logger.info('🚀 微软Rewards监控脚本启动');
        logger.info(`📊 监控间隔: ${config.CHECK_INTERVAL}分钟`);
        logger.info(`🎯 目标商品: ${config.TARGET_PRODUCT_NAME} (${config.TARGET_PRODUCT_POINTS}积分)`);
        
        const monitor = new RewardsMonitor();
        await monitor.start();
        
    } catch (error) {
        logger.error('❌ 程序启动失败:', error);
        process.exit(1);
    }
}

// 优雅关闭处理
process.on('SIGINT', () => {
    logger.info('📴 接收到关闭信号，正在安全退出...');
    process.exit(0);
});

process.on('uncaughtException', (error) => {
    logger.error('💥 未捕获的异常:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('🚫 未处理的Promise拒绝:', reason);
    process.exit(1);
});

main();