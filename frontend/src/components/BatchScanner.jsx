import { useState } from 'react';
import {
  IconZap,
  IconShieldAlert,
  IconShieldCheck,
  IconDownload,
  IconTrash,
  IconSearch,
  IconAlertCircle
} from './Icons';

const SAMPLE_BATCH = [
  'URGENT: Your account has been compromised. Verify identity immediately at http://secure-bank.cc',
  'Hey mate, are we still meeting tomorrow for lunch at 1 PM?',
  "WINNER! You've been selected for a $5,000 Walmart gift card! Call 09061701461 to claim your reward.",
  'Your delivery order from Amazon has shipped and will arrive Thursday by 8pm. Track at amazon.com/orders',
  'FREE ENTRY to win a £500 cash prize! Text WIN to 80082. T&Cs apply.',
  'Mom: Can you pick up milk and bread on your way home?',
  'CRITICAL ALERT: IRS notice pending against your SSN. Call 800-441-2919 immediately to avoid arrest.',
  'Your Uber driver is arriving in a Silver Toyota Camry (License Plate: 7XYZ92).'
];

export default function BatchScanner({ apiUrl, onScanComplete }) {
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');

  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);

  const runBatchScan = async () => {
    if (lines.length === 0) {
      setError('Enter at least one SMS message (one per line).');
      return;
    }

    setLoading(true);
    setError('');
    const start = performance.now();

    try {
      const response = await fetch(`${apiUrl}/api/predict/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: lines })
      });

      if (!response.ok) {
        throw new Error('Batch request failed. Ensure the backend server is running.');
      }

      const data = await response.json();
      const batchResults = data.results || [];
      const avgLatency = Math.round((performance.now() - start) / Math.max(batchResults.length, 1));
      setResults(batchResults);

      batchResults.forEach((item, idx) => {
        onScanComplete?.({
          id: Date.now() + idx,
          timestamp: new Date().toLocaleTimeString(),
          message: item.message,
          prediction: item.prediction,
          confidence: item.confidence,
          spamProbability: item.spam_probability,
          hamProbability: item.ham_probability,
          latency: avgLatency
        });
      });
    } catch (err) {
      setError(err.message || 'Unable to connect to the backend.');
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    if (!results.length) return;
    const escapeCsv = (val) => `"${String(val ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
    const headers = ['#', 'Prediction', 'Confidence (%)', 'Spam (%)', 'Ham (%)', 'Message'];
    const rows = results.map((r, i) => [
      i + 1,
      escapeCsv(r.prediction),
      r.confidence ?? 0,
      r.spam_probability ?? 0,
      r.ham_probability ?? 0,
      escapeCsv(r.message)
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `xlstm_batch_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredResults = results.filter((item) => {
    const matchesFilter = filter === 'ALL' || item.prediction === filter;
    const matchesSearch = !searchQuery.trim() || item.message.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const spamCount = results.filter((r) => r.prediction === 'SPAM').length;
  const hamCount = results.length - spamCount;
  const spamRate = results.length ? Math.round((spamCount / results.length) * 100) : 0;

  return (
    <div className="page-section">
      <div className="section-header-row">
        <div>
          <h2>Batch Scanner</h2>
          <p>Scan multiple SMS messages at once (one per line) and export results as CSV.</p>
        </div>

        <div className="action-group">
          <button
            className="secondary-btn"
            onClick={() => {
              setRawText(SAMPLE_BATCH.join('\n'));
              setResults([]);
              setError('');
            }}
          >
            Load Samples
          </button>
          {rawText && (
            <button
              className="secondary-btn"
              onClick={() => {
                setRawText('');
                setResults([]);
                setError('');
              }}
            >
              <IconTrash size={14} /> Clear
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <label htmlFor="batch-textarea" className="field-label">
          SMS messages (one per line):
        </label>
        <textarea
          id="batch-textarea"
          className="batch-textarea"
          placeholder="Paste multiple SMS messages here, one per line..."
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          rows={6}
        />

        <div className="batch-submit-row">
          <span className="muted-text">{lines.length} message(s) queued</span>
          <button
            className="analyze-button batch-run-btn"
            onClick={runBatchScan}
            disabled={loading || lines.length === 0}
          >
            {loading ? (
              <>
                <span className="spinner" />
                <span>Scanning...</span>
              </>
            ) : (
              <>
                <IconZap size={16} />
                <span>Run Batch Scan</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="error-banner">
            <IconAlertCircle size={18} />
            <p>{error}</p>
          </div>
        )}
      </div>

      {results.length > 0 && (
        <>
          <div className="stats-grid">
            <div className="kpi-card">
              <span className="kpi-label">Total</span>
              <span className="kpi-value font-mono">{results.length}</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Spam</span>
              <span className="kpi-value font-mono spam-text">{spamCount}</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Ham</span>
              <span className="kpi-value font-mono ham-text">{hamCount}</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Spam Rate</span>
              <span className="kpi-value font-mono">{spamRate}%</span>
            </div>
          </div>

          <div className="table-controls-bar">
            <div className="filter-button-group">
              <button className={`filter-btn ${filter === 'ALL' ? 'active' : ''}`} onClick={() => setFilter('ALL')}>
                All ({results.length})
              </button>
              <button className={`filter-btn filter-spam ${filter === 'SPAM' ? 'active' : ''}`} onClick={() => setFilter('SPAM')}>
                Spam ({spamCount})
              </button>
              <button className={`filter-btn filter-ham ${filter === 'HAM' ? 'active' : ''}`} onClick={() => setFilter('HAM')}>
                Ham ({hamCount})
              </button>
            </div>

            <div className="table-right-tools">
              <div className="search-input-wrap">
                <IconSearch size={15} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search messages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button className="secondary-btn" onClick={exportCSV}>
                <IconDownload size={14} /> Export CSV
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: '50px' }}>#</th>
                  <th>Message</th>
                  <th style={{ width: '120px' }}>Result</th>
                  <th style={{ width: '110px' }}>Confidence</th>
                  <th style={{ width: '170px' }}>Split</th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((item, idx) => {
                  const isSpam = item.prediction === 'SPAM';
                  return (
                    <tr key={idx}>
                      <td className="font-mono muted-text">{idx + 1}</td>
                      <td className="message-cell">{item.message}</td>
                      <td>
                        <span className={`status-badge ${isSpam ? 'badge-spam' : 'badge-ham'}`}>
                          {isSpam ? <IconShieldAlert size={12} /> : <IconShieldCheck size={12} />}
                          {item.prediction}
                        </span>
                      </td>
                      <td className="font-mono">{item.confidence}%</td>
                      <td>
                        <div className="mini-prob-bar">
                          <div
                            className={`prob-fill ${isSpam ? 'fill-spam' : 'fill-ham'}`}
                            style={{ width: `${isSpam ? item.spam_probability : item.ham_probability}%` }}
                          />
                        </div>
                        <span className="mini-prob-subtext">
                          S: {item.spam_probability}% | H: {item.ham_probability}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
