export interface Product {
  id: string;
  name: string;
  price: number;
  sales: number;
  rating: number;
  shop: string;
  url: string;
  platform: string;
  image: string;
  crawlTime: string;
}

export interface ScrapedData {
  taskId: string;
  keyword: string;
  timestamp: string;
  products: Product[];
  statistics: {
    averagePrice: number;
    lowestPrice: number;
    highestPrice: number;
    totalProducts: number;
  };
}

export interface ScrapeRequest {
  keyword: string;
  platforms: string[];
  limit?: number;
}

export interface ScrapeResponse {
  success: boolean;
  message: string;
  taskId?: string;
}

export interface AnalysisResult {
  keyword: string;
  totalProducts: number;
  averagePrice: number;
  lowestPrice: number;
  highestPrice: number;
  platformPrices: Record<string, number>;
  salesDistribution: Record<string, number>;
  priceDistribution: Record<string, number>;
  bestValueProducts: Product[];
  lowestPriceByPlatform: Record<string, Product | null>;
}

export interface ResultsResponse {
  success: boolean;
  products: Product[];
  statistics: {
    averagePrice: number;
    lowestPrice: number;
    highestPrice: number;
    totalProducts: number;
  };
  analysis?: AnalysisResult;
}
