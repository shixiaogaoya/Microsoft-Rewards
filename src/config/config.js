require('dotenv').config();

const config = {
    // 微软账户配置
    MS_EMAIL: process.env.MS_EMAIL,
    MS_PASSWORD: process.env.MS_PASSWORD,
    
    // 监控配置
    CHECK_INTERVAL: parseInt(process.env.CHECK_INTERVAL) || 30, // 分钟
    MAX_RETRIES: parseInt(process.env.MAX_RETRIES) || 3,
    RETRY_DELAY: parseInt(process.env.RETRY_DELAY) || 5000, // 毫秒
    
    // 日志配置
    LOG_LEVEL: process.env.LOG_LEVEL || 'info',
    LOG_FILE: process.env.LOG_FILE || 'logs/rewards-monitor.log',
    
    // 浏览器配置
    HEADLESS: process.env.HEADLESS === 'true',
    USER_AGENT: process.env.USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    
    // 目标商品配置
    TARGET_PRODUCT_NAME: process.env.TARGET_PRODUCT_NAME || '肯德基消费券',
    TARGET_PRODUCT_POINTS: parseInt(process.env.TARGET_PRODUCT_POINTS) || 100,
    
    // 微软Rewards URL配置
    URLS: {
        LOGIN: 'https://login.live.com',
        REWARDS_HOME: 'https://rewards.bing.com/',
        REDEEM_PAGE: 'https://rewards.bing.com/redeem/000899036006?form=dash_2',
        KFC_VOUCHER: 'https://rewards.bing.com/redeem/000899036006?form=dash_2'
    },
    
    // 选择器配置
    SELECTORS: {
        LOGIN: {
            EMAIL_INPUT: 'input[name="loginfmt"]',
            PASSWORD_INPUT: 'input[name="passwd"]',
            NEXT_BUTTON: 'input[type="submit"]',
            SIGN_IN_BUTTON: 'input[id="idSIButton9"]'
        },
        REWARDS: {
            POINTS_BALANCE: '.c-subheading-3',
            REDEEM_BUTTON: '[data-bi-name="redeem"]',
            PRODUCT_CARD: '.c-card',
            PRODUCT_TITLE: '.c-heading-6',
            PRODUCT_POINTS: '.reward-points',
            OUT_OF_STOCK: '.out-of-stock, .unavailable',
            CONFIRM_REDEEM: '.confirm-redeem-button'
        }
    }
};

// 验证必需的配置
if (!config.MS_EMAIL || !config.MS_PASSWORD) {
    throw new Error('❌ 请在.env文件中配置微软账户邮箱和密码');
}

module.exports = config;