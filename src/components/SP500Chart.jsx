import React, { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import axios from 'axios';

const COLORS = [
    '#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#8dd1e1', '#a4de6c', '#d0ed57',
    '#4050b5', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#03a9f4', '#00bcd4', '#009688', '#4caf50',
    '#8bc34a', '#cddc39', '#ffeb3b', '#ffc107', '#ff9800', '#ff5722', '#795548', '#9e9e9e', '#607d8b', '#f44336'
];

const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="custom-tooltip" style={{ backgroundColor: '#1e293b', padding: '10px', border: '1px solid #334155', borderRadius: '4px', color: '#f8fafc' }}>
                <p className="label" style={{ fontWeight: 'bold', marginBottom: '5px' }}>{`${data.name} (${data.ticker || 'N/A'})`}</p>
                <p style={{ margin: 0 }}>{`Market Cap: $${data.marketCap.toLocaleString()} M`}</p>
                {data.price && <p style={{ margin: 0 }}>{`Price: $${data.price}`}</p>}
                {data.changePercent && (
                    <p style={{ margin: 0, color: data.changePercent.includes('+') ? '#4ade80' : '#f87171' }}>
                        {`Change: ${data.changePercent}`}
                    </p>
                )}
            </div>
        );
    }
    return null;
};

const SP500Chart = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get('http://localhost:3000/api/sp500');
                const rawData = response.data;

                // Take top 15 and group others
                const top15 = rawData.slice(0, 15).map(item => {
                    // Extract Price and Change% from raw data if available
                    // raw: [Name/Ticker, "Price Change", "Change%", ...]
                    let price = '';
                    let changePercent = '';

                    if (item.raw && item.raw.length > 2) {
                        const priceParts = item.raw[1].split(' ');
                        price = priceParts[0];
                        changePercent = item.raw[2];
                    }

                    return {
                        ...item,
                        price,
                        changePercent
                    };
                });

                const others = rawData.slice(15);
                const othersMarketCap = others.reduce((sum, item) => sum + item.marketCap, 0);

                const chartData = [
                    ...top15,
                    { name: 'Others', ticker: '', marketCap: othersMarketCap }
                ];

                setData(chartData);
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) return <div className="loading">Loading Market Data...</div>;
    if (data.length === 0) return <div className="loading">No data available. Is the server running?</div>;

    return (
        <div className="chart-container">
            <h2>S&P 500 Top 15 Constituents by Market Cap</h2>
            <div style={{ width: '100%', height: 500 }}>
                <ResponsiveContainer>
                    <PieChart>
                        <Pie
                            data={data}
                            cx="50%"
                            cy="50%"
                            labelLine={true}
                            startAngle={90}
                            endAngle={-270}
                            label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name, ticker, x, y, stroke, fill }) => {
                                const textAnchor = x > cx ? 'start' : 'end';
                                return (
                                    <text
                                        x={x}
                                        y={y}
                                        fill={fill}
                                        textAnchor={textAnchor}
                                        dominantBaseline="central"
                                        style={{ fontSize: '12px', fontWeight: '500' }}
                                    >
                                        {name === 'Others' ? `Others ${(percent * 100).toFixed(0)}%` : `${name} (${ticker}) ${(percent * 100).toFixed(1)}%`}
                                    </text>
                                );
                            }}
                            outerRadius={220}
                            fill="#8884d8"
                            dataKey="marketCap"
                        >
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default SP500Chart;