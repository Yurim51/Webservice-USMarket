import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import axios from 'axios';

const IndexChart = () => {
    const [data, setData] = useState([]);
    const [range, setRange] = useState('1mo');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentPrice, setCurrentPrice] = useState(null);
    const [priceChange, setPriceChange] = useState(null);
    const [percentChange, setPercentChange] = useState(null);

    const ranges = [
        { label: '1D', value: '1d' },
        { label: '5D', value: '5d' },
        { label: '1M', value: '1mo' },
        { label: '1Y', value: '1y' },
        { label: '5Y', value: '5y' }
    ];

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await axios.get(`http://localhost:3000/api/sp500-index?range=${range}`);
                const result = response.data.chart.result[0];

                if (!result) throw new Error('No data received');

                const timestamps = result.timestamp;
                const quotes = result.indicators.quote[0];
                const closes = quotes.close;

                const formattedData = timestamps.map((ts, index) => ({
                    time: ts * 1000,
                    price: closes[index]
                })).filter(item => item.price !== null); // Filter out nulls (common in Yahoo data)

                setData(formattedData);

                // Set current summary info
                const meta = result.meta;
                setCurrentPrice(meta.regularMarketPrice);
                // Calculate change based on range or simplified logic
                if (formattedData.length > 0) {
                    const latest = formattedData[formattedData.length - 1].price;
                    const start = formattedData[0].price;
                    const change = latest - start;
                    const percent = (change / start) * 100;

                    // Prefer meta data if available for 1D, otherwise calc
                    if (range === '1d') {
                        setPriceChange(latest - meta.chartPreviousClose);
                        setPercentChange(((latest - meta.chartPreviousClose) / meta.chartPreviousClose) * 100);
                    } else {
                        setPriceChange(change);
                        setPercentChange(percent);
                    }
                }

            } catch (err) {
                console.error(err);
                setError('Failed to load data');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [range]);

    const formatXAxis = (tickItem) => {
        const date = new Date(tickItem);
        if (range === '1d' || range === '5d') {
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: '2-digit' });
    };

    return (
        <div className="index-chart-container" style={{ width: '100%', height: '100%', padding: '1rem', color: 'white' }}>
            <div className="chart-header" style={{ marginBottom: '1rem' }}>
                <h3>S&P 500 Index</h3>
                <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                    {currentPrice ? currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '---'}
                </div>
                <div style={{ color: priceChange >= 0 ? '#4ade80' : '#f87171' }}>
                    {priceChange ? `${priceChange >= 0 ? '+' : ''}${priceChange.toFixed(2)} (${percentChange.toFixed(2)}%)` : '---'}
                </div>
            </div>

            <div className="range-selector" style={{ display: 'flex', gap: '8px', marginBottom: '1rem' }}>
                {ranges.map(r => (
                    <button
                        key={r.value}
                        onClick={() => setRange(r.value)}
                        style={{
                            padding: '6px 12px',
                            backgroundColor: range === r.value ? '#3b82f6' : '#1e293b',
                            color: 'white',
                            border: '1px solid #334155',
                            borderRadius: '6px',
                            cursor: 'pointer'
                        }}
                    >
                        {r.label}
                    </button>
                ))}
            </div>

            {loading ? (
                <div style={{ height: 500, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>
            ) : error ? (
                <div style={{ height: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f87171' }}>{error}</div>
            ) : (
                <div style={{ width: '100%', height: 500 }}>
                    <ResponsiveContainer>
                        <AreaChart data={data}>
                            <defs>
                                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                            <XAxis
                                dataKey="time"
                                tickFormatter={formatXAxis}
                                stroke="#94a3b8"
                                minTickGap={50}
                            />
                            <YAxis
                                domain={['auto', 'auto']}
                                stroke="#94a3b8"
                                tickFormatter={(val) => val.toLocaleString()}
                            />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: 'white' }}
                                labelFormatter={(label) => new Date(label).toLocaleString()}
                                formatter={(value) => [value.toLocaleString(undefined, { minimumFractionDigits: 2 }), 'Price']}
                            />
                            <Area
                                type="monotone"
                                dataKey="price"
                                stroke="#3b82f6"
                                fillOpacity={1}
                                fill="url(#colorPrice)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    );
};

export default IndexChart;