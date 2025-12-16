import express from 'express';
import cors from 'cors';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import cron from 'node-cron';
import { fileURLToPath } from 'url';
import scrapeSP500 from './crawler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, '../data/sp500.json');

app.use(cors());
app.use(express.json());

// API to get S&P 500 data
app.get('/api/sp500', (req, res) => {
    if (fs.existsSync(DATA_FILE)) {
        const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        res.json(data);
    } else {
        res.status(404).json({ message: 'Data not found. Please wait for the crawler to run.' });
    }
});

// Manual trigger for testing
app.post('/api/crawl', async (req, res) => {
    try {
        const data = await scrapeSP500();
        res.json({ message: 'Crawling completed', count: data ? data.length : 0 });
    } catch (error) {
        res.status(500).json({ error: 'Crawling failed' });
    }
});

// Proxy for Yahoo Finance Data
app.get('/api/sp500-index', async (req, res) => {
    const { range } = req.query;
    let apiRange = '1d';
    let apiInterval = '2m';

    switch (range) {
        case '1d': apiRange = '1d'; apiInterval = '2m'; break;
        case '5d': apiRange = '5d'; apiInterval = '15m'; break;
        case '1mo': apiRange = '1mo'; apiInterval = '1d'; break;
        case '1y': apiRange = '1y'; apiInterval = '1d'; break;
        case '5y': apiRange = '5y'; apiInterval = '1wk'; break;
        default: apiRange = '1mo'; apiInterval = '1d';
    }

    try {
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?range=${apiRange}&interval=${apiInterval}`;
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0'
            }
        });
        res.json(response.data);
    } catch (error) {
        console.error('Error fetching Yahoo Finance data:', error.message);
        res.status(500).json({ error: 'Failed to fetch market data' });
    }
});

// Schedule: Daily at 6:00 AM
cron.schedule('0 6 * * *', () => {
    console.log('Running scheduled scrape at 6:00 AM');
    scrapeSP500();
});

// Run crawler on startup if data doesn't exist
if (!fs.existsSync(DATA_FILE)) {
    console.log('Data file not found. Running initial scrape...');
    scrapeSP500();
}

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});