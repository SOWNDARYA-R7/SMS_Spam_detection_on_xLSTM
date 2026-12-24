import { useState, useEffect } from 'react';
import Header from './components/Header';
import LiveInspector from './components/LiveInspector';
import BatchScanner from './components/BatchScanner';
import AuditHistory from './components/AuditHistory';
import './App.css';

const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const STORAGE_THEME = 'xlstm_theme';
const STORAGE_HISTORY = 'xlstm_audit_history';

export default function App() {
  const [activeTab, setActiveTab] = useState('inspector');
  const [selectedScan, setSelectedScan] = useState({ id: 0, message: '' });
  const [latency, setLatency] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem(STORAGE_THEME) || 'dark');
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_HISTORY)) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_THEME, theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    const ping = async () => {
      const start = performance.now();
      try {
        const res = await fetch(`${API_URL}/api/health`);
        if (res.ok && active) {
          setLatency(Math.round(performance.now() - start));
        } else if (active) {
          setLatency(null);
        }
      } catch {
        if (active) setLatency(null);
      }
    };

    ping();
    const id = setInterval(ping, 15000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const handleScanComplete = (record) => {
    setHistory((prev) => {
      const updated = [record, ...prev].slice(0, 100);
      try {
        localStorage.setItem(STORAGE_HISTORY, JSON.stringify(updated));
      } catch {
        // Ignore storage quota errors
      }
      return updated;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem(STORAGE_HISTORY);
  };

  const handleSelectScan = (message) => {
    setSelectedScan((prev) => ({ id: prev.id + 1, message }));
    setActiveTab('inspector');
  };

  return (
    <div className="dashboard-app">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        setTheme={setTheme}
        latency={latency}
        historyCount={history.length}
      />

      <main className="dashboard-main-content">
        {activeTab === 'inspector' && (
          <LiveInspector
            key={selectedScan.id}
            apiUrl={API_URL}
            initialMessage={selectedScan.message}
            onScanComplete={handleScanComplete}
          />
        )}
        {activeTab === 'batch' && (
          <BatchScanner apiUrl={API_URL} onScanComplete={handleScanComplete} />
        )}
        {activeTab === 'history' && (
          <AuditHistory
            history={history}
            onClearHistory={handleClearHistory}
            onSelectScan={handleSelectScan}
          />
        )}
      </main>

      <footer className="dashboard-footer">
        <div className="footer-content">
          <span>xLSTM Sentinel — SMS Spam Detection</span>
          <span>PyTorch • FastAPI • React</span>
        </div>
      </footer>
    </div>
  );
}
