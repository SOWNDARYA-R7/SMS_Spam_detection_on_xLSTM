import { useState } from 'react';
import {
  IconHistory,
  IconShieldAlert,
  IconShieldCheck,
  IconTrash,
  IconDownload,
  IconSearch,
  IconArrowRight
} from './Icons';

export default function AuditHistory({ history = [], onClearHistory, onSelectScan }) {
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const filtered = history.filter((item) => {
    const matchesFilter = filter === 'ALL' || item.prediction === filter;
    const matchesSearch = !search.trim() || item.message.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const spamCount = history.filter((h) => h.prediction === 'SPAM').length;
  const hamCount = history.length - spamCount;

  const exportCSV = () => {
    if (!history.length) return;
    const escapeCsv = (val) => `"${String(val ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
    const headers = ['Timestamp', 'Prediction', 'Confidence (%)', 'Spam (%)', 'Ham (%)', 'Message'];
    const rows = history.map((h) => [
      escapeCsv(h.timestamp),
      escapeCsv(h.prediction),
      h.confidence ?? 0,
      h.spamProbability ?? h.spam_probability ?? 0,
      h.hamProbability ?? h.ham_probability ?? 0,
      escapeCsv(h.message)
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `xlstm_history_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-section">
      <div className="section-header-row">
        <div>
          <h2>Scan History</h2>
          <p>Messages checked during this browser session.</p>
        </div>

        {history.length > 0 && (
          <div className="action-group">
            <button className="secondary-btn" onClick={exportCSV}>
              <IconDownload size={14} /> Export CSV
            </button>
            <button className="secondary-btn text-danger" onClick={onClearHistory}>
              <IconTrash size={14} /> Clear
            </button>
          </div>
        )}
      </div>

      {history.length === 0 ? (
        <div className="card empty-state">
          <div className="placeholder-icon-wrap">
            <IconHistory size={38} />
          </div>
          <h4>No scans yet</h4>
          <p>Check messages in Live Inspector or Batch Scanner to see them here.</p>
        </div>
      ) : (
        <>
          <div className="table-controls-bar">
            <div className="filter-button-group">
              <button className={`filter-btn ${filter === 'ALL' ? 'active' : ''}`} onClick={() => setFilter('ALL')}>
                All ({history.length})
              </button>
              <button className={`filter-btn filter-spam ${filter === 'SPAM' ? 'active' : ''}`} onClick={() => setFilter('SPAM')}>
                Spam ({spamCount})
              </button>
              <button className={`filter-btn filter-ham ${filter === 'HAM' ? 'active' : ''}`} onClick={() => setFilter('HAM')}>
                Ham ({hamCount})
              </button>
            </div>

            <div className="search-input-wrap">
              <IconSearch size={15} className="search-icon" />
              <input
                type="text"
                placeholder="Search history..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="history-list">
            {filtered.map((item) => {
              const isSpam = item.prediction === 'SPAM';
              return (
                <div key={item.id} className="history-row">
                  <div className="history-left">
                    <span className={`status-badge ${isSpam ? 'badge-spam' : 'badge-ham'}`}>
                      {isSpam ? <IconShieldAlert size={12} /> : <IconShieldCheck size={12} />}
                      {item.prediction}
                    </span>
                    <span className="muted-text font-mono">{item.timestamp}</span>
                  </div>

                  <p className="history-message">{item.message}</p>

                  <div className="history-right">
                    <strong className="font-mono">{item.confidence}%</strong>
                    <button
                      className="secondary-btn small-btn"
                      onClick={() => onSelectScan?.(item.message)}
                    >
                      Inspect <IconArrowRight size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
