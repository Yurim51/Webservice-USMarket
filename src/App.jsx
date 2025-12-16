import React from 'react';
import SP500Chart from './components/SP500Chart';
import IndexChart from './components/IndexChart';
import './App.css';

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">S&P 500 <span className="highlight">Visualizer</span></div>
        <p className="subtitle">Daily Market Composition & Index Tracker</p>
      </header>
      <main className="main-content">
        <div className="dashboard-grid">
          <div className="card">
            <IndexChart />
          </div>
          <div className="card">
            <SP500Chart />
          </div>
        </div>
      </main>
      <footer className="footer">
        <p>Data Source: Hankyung Global Market | Updates Daily at 06:00 AM</p>
      </footer>
    </div>
  );
}

export default App;