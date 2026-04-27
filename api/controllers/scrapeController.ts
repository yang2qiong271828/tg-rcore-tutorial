import { Request, Response } from 'express';
import { ScrapeService } from '../services/scrapeService';
import { AnalysisService } from '../services/analysisService';
import { ScrapeRequest, ScrapeResponse, ResultsResponse } from '../types';

export class ScrapeController {
  private scrapeService = new ScrapeService();
  private analysisService = new AnalysisService();
  
  async startScrape(req: Request, res: Response<ScrapeResponse>) {
    try {
      const { keyword, platforms, limit = 10 }: ScrapeRequest = req.body;
      
      if (!keyword || !platforms || platforms.length === 0) {
        return res.status(400).json({
          success: false,
          message: '关键词和平台不能为空'
        });
      }
      
      // 启动数据采集
      const scrapedData = await this.scrapeService.scrape(keyword, platforms, limit);
      
      return res.json({
        success: true,
        message: '数据采集任务已启动',
        taskId: scrapedData.taskId
      });
    } catch (error) {
      console.error('启动数据采集失败:', error);
      return res.status(500).json({
        success: false,
        message: '数据采集失败，请稍后重试'
      });
    }
  }
  
  async getResults(req: Request, res: Response<ResultsResponse>) {
    try {
      const { taskId, sortBy = 'price', order = 'asc' } = req.query;
      
      if (!taskId) {
        return res.status(400).json({
        success: false,
        products: [],
        statistics: {
          averagePrice: 0,
          lowestPrice: 0,
          highestPrice: 0,
          totalProducts: 0
        },
        analysis: {
          keyword: '',
          totalProducts: 0,
          averagePrice: 0,
          lowestPrice: 0,
          highestPrice: 0,
          platformPrices: {},
          salesDistribution: {},
          priceDistribution: {},
          bestValueProducts: [],
          lowestPriceByPlatform: {}
        }
      });
      }
      
      // 加载数据
      const scrapedData = this.scrapeService.loadData(taskId as string);
      
      if (!scrapedData) {
        return res.status(404).json({
        success: false,
        products: [],
        statistics: {
          averagePrice: 0,
          lowestPrice: 0,
          highestPrice: 0,
          totalProducts: 0
        },
        analysis: {
          keyword: '',
          totalProducts: 0,
          averagePrice: 0,
          lowestPrice: 0,
          highestPrice: 0,
          platformPrices: {},
          salesDistribution: {},
          priceDistribution: {},
          bestValueProducts: [],
          lowestPriceByPlatform: {}
        }
      });
      }
      
      // 清洗数据
      const cleanedProducts = this.scrapeService.cleanData(scrapedData.products);
      
      // 排序数据
      let sortedProducts = cleanedProducts;
      switch (sortBy) {
        case 'price':
          sortedProducts = this.scrapeService.sortProductsByPrice(cleanedProducts, order as 'asc' | 'desc');
          break;
        case 'sales':
          sortedProducts = this.scrapeService.sortProductsBySales(cleanedProducts, order as 'asc' | 'desc');
          break;
        case 'rating':
          sortedProducts = this.scrapeService.sortProductsByRating(cleanedProducts, order as 'asc' | 'desc');
          break;
      }
      
      // 生成分析报告
      const analysis = this.analysisService.generateAnalysisReport(scrapedData);
      
      return res.json({
        success: true,
        products: sortedProducts,
        statistics: scrapedData.statistics,
        analysis
      });
    } catch (error) {
      console.error('获取结果失败:', error);
      return res.status(500).json({
        success: false,
        products: [],
        statistics: {
          averagePrice: 0,
          lowestPrice: 0,
          highestPrice: 0,
          totalProducts: 0
        },
        analysis: {
          keyword: '',
          totalProducts: 0,
          averagePrice: 0,
          lowestPrice: 0,
          highestPrice: 0,
          platformPrices: {},
          salesDistribution: {},
          priceDistribution: {},
          bestValueProducts: [],
          lowestPriceByPlatform: {}
        }
      });
    }
  }
}
