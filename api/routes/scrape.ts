import express from 'express'
import { ScrapeController } from '../controllers/scrapeController'

const router = express.Router()
const scrapeController = new ScrapeController()

// 启动数据采集任务
router.post('/start', scrapeController.startScrape.bind(scrapeController))

// 获取采集结果
router.get('/results', scrapeController.getResults.bind(scrapeController))

export default router
