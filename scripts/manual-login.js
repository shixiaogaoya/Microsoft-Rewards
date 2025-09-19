const BrowserManager = require('../src/monitor/BrowserManager');

async function main() {
    const browserManager = new BrowserManager();
    
    try {
        console.log('🚀 启动手动登录助手...');
        
        // 初始化浏览器
        await browserManager.initialize();
        
        // 执行手动登录
        await browserManager.manualLogin();
        
        console.log('✅ 手动登录完成！');
        console.log('🍪 登录状态已保存');
        console.log('💡 现在可以运行 "npm start" 启动监控脚本');
        
        // 关闭浏览器
        await browserManager.close();
        
    } catch (error) {
        console.error('❌ 手动登录失败:', error.message);
        await browserManager.close();
        process.exit(1);
    }
}

main();