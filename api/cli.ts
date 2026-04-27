#!/usr/bin/env node
import { program } from 'commander';
import { ScrapeService } from './services/scrapeService';

const scrapeService = new ScrapeService();

program
  .version('1.0.0')
  .description('电商商品价格采集与对比工具');

program
  .command('scrape <keyword>')
  .description('采集指定关键词的商品数据')
  .option('-p, --platforms <platforms>', '要采集的平台，逗号分隔，如：jd,taobao,pdd', 'jd,taobao,pdd')
  .option('-l, --limit <limit>', '每个平台采集的商品数量', '10')
  .action(async (keyword, options) => {
    console.log(`开始采集关键词 "${keyword}" 的商品数据...`);
    
    const platforms = options.platforms.split(',');
    const limit = parseInt(options.limit);
    
    try {
      const result = await scrapeService.scrape(keyword, platforms, limit);
      
      console.log(`\n采集完成！`);
      console.log(`任务ID: ${result.taskId}`);
      console.log(`采集到 ${result.statistics.totalProducts} 个商品`);
      console.log(`平均价格: ¥${result.statistics.averagePrice}`);
      console.log(`最低价格: ¥${result.statistics.lowestPrice}`);
      console.log(`最高价格: ¥${result.statistics.highestPrice}`);
      
      // 按价格排序并显示前10个商品
      const sortedProducts = scrapeService.sortProductsByPrice(result.products);
      console.log(`\n价格从低到高排序的前10个商品：`);
      sortedProducts.slice(0, 10).forEach((product, index) => {
        console.log(`${index + 1}. ${product.platform} - ${product.name} - ¥${product.price} - 销量: ${product.sales}`);
      });
      
    } catch (error) {
      console.error('采集失败:', error);
    }
  });

program
  .command('results <taskId>')
  .description('查看采集结果')
  .option('-s, --sort <sort>', '排序方式：price, sales, rating', 'price')
  .option('-o, --order <order>', '排序顺序：asc, desc', 'asc')
  .action((taskId, options) => {
    console.log(`查看任务 ${taskId} 的采集结果...`);
    
    const data = scrapeService.loadData(taskId);
    
    if (!data) {
      console.error('未找到该任务的结果');
      return;
    }
    
    console.log(`\n任务信息：`);
    console.log(`关键词: ${data.keyword}`);
    console.log(`采集时间: ${new Date(data.timestamp).toLocaleString()}`);
    console.log(`采集到 ${data.statistics.totalProducts} 个商品`);
    console.log(`平均价格: ¥${data.statistics.averagePrice}`);
    console.log(`最低价格: ¥${data.statistics.lowestPrice}`);
    console.log(`最高价格: ¥${data.statistics.highestPrice}`);
    
    // 清洗和排序数据
    const cleanedProducts = scrapeService.cleanData(data.products);
    let sortedProducts = cleanedProducts;
    
    switch (options.sort) {
      case 'price':
        sortedProducts = scrapeService.sortProductsByPrice(cleanedProducts, options.order as 'asc' | 'desc');
        break;
      case 'sales':
        sortedProducts = scrapeService.sortProductsBySales(cleanedProducts, options.order as 'asc' | 'desc');
        break;
      case 'rating':
        sortedProducts = scrapeService.sortProductsByRating(cleanedProducts, options.order as 'asc' | 'desc');
        break;
    }
    
    console.log(`\n排序结果（按${options.sort} ${options.order === 'asc' ? '升序' : '降序'}）：`);
    sortedProducts.forEach((product, index) => {
      console.log(`${index + 1}. ${product.platform} - ${product.name} - ¥${product.price} - 销量: ${product.sales} - 评分: ${product.rating}`);
    });
  });

program.parse(process.argv);
