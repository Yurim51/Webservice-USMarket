import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, '../data/sp500.json');

async function scrapeSP500() {
    console.log('Starting S&P 500 scrape...');
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1920,1080'],
        defaultViewport: { width: 1920, height: 1080 }
    });
    const page = await browser.newPage();

    try {
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

        await page.goto('https://www.hankyung.com/globalmarket/usa-stock-sp500', {
            waitUntil: 'networkidle2',
            timeout: 60000
        });

        // Wait for the list to load
        await page.waitForSelector('a.stock-item', { timeout: 30000 });

        const data = await page.evaluate(() => {
            // Find all rows that contain a stock item
            const rows = Array.from(document.querySelectorAll('tr'));
            const results = [];

            rows.forEach(row => {
                const stockItem = row.querySelector('a.stock-item');
                if (stockItem) {
                    const nameDiv = stockItem.querySelector('.stock-name');
                    const tickerDiv = stockItem.querySelector('.symbol');

                    const name = nameDiv ? nameDiv.textContent.trim() : '';
                    const ticker = tickerDiv ? tickerDiv.textContent.trim() : '';

                    const tds = Array.from(row.querySelectorAll('td'));
                    const rawValues = tds.map(td => td.textContent.trim().replace(/\s+/g, ' '));

                    results.push({
                        name,
                        ticker,
                        rawValues
                    });
                }
            });

            return results;
        });

        // Process data
        const processedData = data.map(item => {
            // rawValues: [Name/Ticker, Price, Change, Change%, Volume, Value, MarketCap, 52W]
            // Market Cap is usually index 5 (6th column)
            // Example: ["엔비디아\nNVDA", "176.29", "1.27", "+0.73%", "163,288,949", "28,888,459.67", "4,283,847.00", "86.62"]

            let marketCap = 0;
            if (item.rawValues.length >= 6) {
                const marketCapStr = item.rawValues[5];
                // Remove commas
                marketCap = parseFloat(marketCapStr.replace(/,/g, ''));
            }

            return {
                name: item.name,
                ticker: item.ticker,
                marketCap: marketCap || 0,
                raw: item.rawValues
            };
        });

        // Sort by market cap desc
        processedData.sort((a, b) => b.marketCap - a.marketCap);

        // Calculate ratios
        const totalMarketCap = processedData.reduce((sum, item) => sum + item.marketCap, 0);
        const finalData = processedData.map(item => ({
            ...item,
            ratio: totalMarketCap ? (item.marketCap / totalMarketCap) * 100 : 0
        }));

        fs.writeFileSync(DATA_FILE, JSON.stringify(finalData, null, 2));
        console.log(`Scraped ${finalData.length} items. Saved to ${DATA_FILE}`);

        return finalData;

    } catch (error) {
        console.error('Scraping failed:', error);
    } finally {
        await browser.close();
    }
}

// Execute if run directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    scrapeSP500();
}

export default scrapeSP500;