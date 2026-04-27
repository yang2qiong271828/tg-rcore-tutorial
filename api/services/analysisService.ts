import { Product, ScrapedData } from '../types';

export class AnalysisService {
  // 计算商品的性价比得分
  calculateValueScore(product: Product): number {
    // 性价比得分 = (销量 * 评分) / 价格
    // 这里使用简单的计算公式，可以根据实际需求调整
    if (product.price <= 0) return 0;
    
    const score = (product.sales * product.rating) / product.price;
    // 归一化得分，使其在0-100之间
    return Math.min(Math.round(score * 10), 100);
  }
  
  // 找出性价比最高的商品
  findBestValueProducts(products: Product[], limit: number = 5): Product[] {
    // 计算每个商品的性价比得分
    const productsWithScore = products.map(product => ({
      ...product,
      valueScore: this.calculateValueScore(product)
    }));
    
    // 按性价比得分排序
    productsWithScore.sort((a, b) => (b.valueScore || 0) - (a.valueScore || 0));
    
    // 返回前N个商品
    return productsWithScore.slice(0, limit);
  }
  
  // 分析各平台的平均价格
  analyzePlatformPrices(products: Product[]) {
    const platformPrices: Record<string, number[]> = {};
    
    // 按平台分组价格
    products.forEach(product => {
      if (!platformPrices[product.platform]) {
        platformPrices[product.platform] = [];
      }
      platformPrices[product.platform].push(product.price);
    });
    
    // 计算每个平台的平均价格
    const platformAvgPrices: Record<string, number> = {};
    Object.entries(platformPrices).forEach(([platform, prices]) => {
      const avgPrice = prices.reduce((sum, price) => sum + price, 0) / prices.length;
      platformAvgPrices[platform] = parseFloat(avgPrice.toFixed(2));
    });
    
    return platformAvgPrices;
  }
  
  // 分析销量分布
  analyzeSalesDistribution(products: Product[]) {
    // 将销量分为几个区间
    const salesRanges = {
      '0-100': 0,
      '101-1000': 0,
      '1001-10000': 0,
      '10001+': 0
    };
    
    products.forEach(product => {
      if (product.sales <= 100) {
        salesRanges['0-100']++;
      } else if (product.sales <= 1000) {
        salesRanges['101-1000']++;
      } else if (product.sales <= 10000) {
        salesRanges['1001-10000']++;
      } else {
        salesRanges['10001+']++;
      }
    });
    
    return salesRanges;
  }
  
  // 分析价格分布
  analyzePriceDistribution(products: Product[]) {
    // 将价格分为几个区间
    const priceRanges = {
      '0-50': 0,
      '51-200': 0,
      '201-500': 0,
      '501-1000': 0,
      '1001+': 0
    };
    
    products.forEach(product => {
      if (product.price <= 50) {
        priceRanges['0-50']++;
      } else if (product.price <= 200) {
        priceRanges['51-200']++;
      } else if (product.price <= 500) {
        priceRanges['201-500']++;
      } else if (product.price <= 1000) {
        priceRanges['501-1000']++;
      } else {
        priceRanges['1001+']++;
      }
    });
    
    return priceRanges;
  }
  
  // 生成综合分析报告
  generateAnalysisReport(data: ScrapedData) {
    const products = data.products;
    
    // 计算基本统计信息
    const platformPrices = this.analyzePlatformPrices(products);
    const salesDistribution = this.analyzeSalesDistribution(products);
    const priceDistribution = this.analyzePriceDistribution(products);
    const bestValueProducts = this.findBestValueProducts(products);
    
    // 找出每个平台的最低价格商品
    const lowestPriceByPlatform: Record<string, Product | null> = {};
    products.forEach(product => {
      if (!lowestPriceByPlatform[product.platform] || 
          product.price < lowestPriceByPlatform[product.platform]!.price) {
        lowestPriceByPlatform[product.platform] = product;
      }
    });
    
    return {
      keyword: data.keyword,
      totalProducts: data.statistics.totalProducts,
      averagePrice: data.statistics.averagePrice,
      lowestPrice: data.statistics.lowestPrice,
      highestPrice: data.statistics.highestPrice,
      platformPrices,
      salesDistribution,
      priceDistribution,
      bestValueProducts,
      lowestPriceByPlatform
    };
  }
}
