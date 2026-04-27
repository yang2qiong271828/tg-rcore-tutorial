#!/usr/bin/env node

import axios from 'axios';

async function testScrape() {
  console.log('测试数据采集功能...');
  
  try {
    // 测试启动数据采集
    const scrapeResponse = await axios.post('http://localhost:3001/api/scrape/start', {
      keyword: 'iPhone 15 Pro',
      platforms: ['jd', 'taobao', 'pdd'],
      limit: 5
    });
    
    console.log('数据采集启动响应:', scrapeResponse.data);
    
    if (scrapeResponse.data.success && scrapeResponse.data.taskId) {
      const taskId = scrapeResponse.data.taskId;
      console.log(`任务ID: ${taskId}`);
      
      // 轮询获取结果
      let attempts = 0;
      const maxAttempts = 10;
      
      while (attempts < maxAttempts) {
        console.log(`尝试获取结果 (${attempts + 1}/${maxAttempts})...`);
        
        try {
          const resultsResponse = await axios.get(`http://localhost:3001/api/scrape/results?taskId=${taskId}&sortBy=price&order=asc`);
          
          if (resultsResponse.data.success && resultsResponse.data.products.length > 0) {
            console.log('数据采集成功!');
            console.log(`采集到 ${resultsResponse.data.statistics.totalProducts} 个商品`);
            console.log(`平均价格: ¥${resultsResponse.data.statistics.averagePrice}`);
            console.log(`最低价格: ¥${resultsResponse.data.statistics.lowestPrice}`);
            console.log(`最高价格: ¥${resultsResponse.data.statistics.highestPrice}`);
            
            // 显示前5个商品
            console.log('\n前5个商品:');
            resultsResponse.data.products.slice(0, 5).forEach((product, index) => {
              console.log(`${index + 1}. ${product.platform} - ${product.name} - ¥${product.price} - 销量: ${product.sales}`);
            });
            
            // 显示分析结果
            if (resultsResponse.data.analysis) {
              console.log('\n分析结果:');
              console.log('平台平均价格:', resultsResponse.data.analysis.platformPrices);
              console.log('销量分布:', resultsResponse.data.analysis.salesDistribution);
              console.log('价格分布:', resultsResponse.data.analysis.priceDistribution);
            }
            
            return;
          }
        } catch (error) {
          console.error('获取结果失败:', error.message);
        }
        
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 3000)); // 等待3秒
      }
      
      console.log('获取结果超时');
    } else {
      console.log('启动数据采集失败:', scrapeResponse.data.message);
    }
  } catch (error) {
    console.error('测试失败:', error.message);
  }
}

testScrape();
