import { useState, useMemo } from 'react';
import {
  IconShield,
  IconShieldAlert,
  IconShieldCheck,
  IconCopy,
  IconCheck,
  IconTrash,
  IconArrowRight,
  IconAlertCircle,
  IconZap
} from './Icons';

const PRESETS = [
  { label: 'Bank Fraud', badge: 'Spam', text: 'URGENT: Your Chase bank account has been flagged for suspicious activity. Verify identity immediately at http://chase-security-verify.cc to prevent permanent suspension.' },
  { label: 'Package Scam', badge: 'Spam', text: 'USPS Notice: Your parcel package #US88219 could not be delivered due to missing house number. Please update info at bit.ly/usps-track-now within 12 hours.' },
  { label: 'Prize Claim', badge: 'Spam', text: 'Congratulations! You have been selected as our lucky cash winner of $1,000,000! Text CLAIM to 88484 now to receive your transfer wire.' },
  { label: 'Casual Chat', badge: 'Ham', text: 'Hey Sarah! Are we still meeting tomorrow for coffee at 10 AM at the cafe downtown? Let me know if that time works for you.' }
];

const SPAM_KEYWORDS = [
  'urgent', 'congratulations', 'winner', 'free', 'prize', 'claim', 'cash',
  'suspended', 'verify', 'account', 'password', 'wire', 'transfer', 'call now',
  'click here', 'limited time', 'selected', 'won', 'lottery', 'crypto', 'bonus'
];

async function requestPrediction(apiUrl, message) {
  const start = performance.now();
  const response = await fetch(`${apiUrl}/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message })
  });
  const data = await response.json();
  const latency = Math.round(performance.now() - start);
  if (!response.ok) {
    throw new Error(data.detail || 'Prediction failed');
  }
  return {
    data,
    latency,
    record: {
      id: Date.now(),
      timestamp: new Date().toLocaleTimeString(),
      message,
      prediction: data.prediction,
      confidence: data.confidence,
      spamProbability: data.spam_probability,
      hamProbability: data.ham_probability,
      latency
    }
  };
}

export default function LiveInspector({ apiUrl, initialMessage = '', onScanComplete }) {
  const [message, setMessage] = useState(initialMessage);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [scanLatency, setScanLatency] = useState(null);

  const signals = useMemo(() => {
    if (!message.trim()) return null;
    const lower = message.toLowerCase();
    const letters = message.replace(/[^a-zA-Z]/g, '');
    const caps = message.replace(/[^A-Z]/g, '');

    return {
      keywords: SPAM_KEYWORDS.filter((kw) => lower.includes(kw)),
      urls: message.match(/(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+\.(cc|xyz|tk|top|info|ru|live)[^\s]*)/gi) || [],
      phones: message.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\b\d{5,6}\b/g) || [],
      capsRatio: letters.length ? Math.round((caps.length / letters.length) * 100) : 0,
      charCount: message.length,
      wordCount: message.trim().split(/\s+/).filter(Boolean).length
    };
  }, [message]);

  const handlePredict = async (text = message) => {
    const target = text.trim();
    if (!target) {
      setError('Please enter an SMS message.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data, latency, record } = await requestPrediction(apiUrl, target);
      setScanLatency(latency);
      setResult(data);
      onScanComplete?.(record);
    } catch (err) {
      setError(err.message || 'Cannot reach API. Ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(
      `Prediction: ${result.prediction} (${result.confidence}%)\nSpam: ${result.spam_probability}% | Ham: ${result.ham_probability}%\nMessage: "${message}"`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClear = () => {
    setMessage('');
    setResult(null);
    setError('');
    setScanLatency(null);
  };

  const isSpam = result?.prediction === 'SPAM';

  return (
    <div className="page-section">
      <div className="section-header-row">
        <div>
          <h2>SMS Spam Inspector</h2>
          <p>Paste a message or pick a sample below to classify it as Spam or Ham.</p>
        </div>
      </div>

      <div className="preset-strip">
        <span className="preset-label">Samples:</span>
        <div className="preset-buttons">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className={`preset-chip ${p.badge === 'Spam' ? 'chip-spam' : 'chip-ham'}`}
              onClick={() => {
                setMessage(p.text);
                setResult(null);
                setError('');
                handlePredict(p.text);
              }}
              title={p.text}
            >
              <span className="preset-dot" />
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="inspector-grid">
        <div className="card">
          <div className="card-header">
            <h3>Message Input</h3>
            {message && (
              <button className="text-action-btn" onClick={handleClear}>
                <IconTrash size={14} /> Clear
              </button>
            )}
          </div>

          <div className="textarea-wrapper">
            <textarea
              className="message-textarea"
              placeholder="Paste or type an SMS message here..."
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (result) setResult(null);
                if (error) setError('');
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handlePredict();
                }
              }}
              rows={6}
            />
            <div className="textarea-footer">
              <div className="character-stats">
                <span>{signals?.charCount || 0} chars</span>
                <span className="separator">•</span>
                <span>{signals?.wordCount || 0} words</span>
                {signals?.capsRatio > 25 && (
                  <>
                    <span className="separator">•</span>
                    <span className="warn-badge">{signals.capsRatio}% CAPS</span>
                  </>
                )}
              </div>
              <span className="hotkey-hint"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> to scan</span>
            </div>
          </div>

          {signals && (
            <div className="heuristic-bar">
              <div className="heuristic-title">
                <IconZap size={13} /> Quick Signals
              </div>
              <div className="heuristic-tags">
                {signals.keywords.length > 0 ? (
                  <span className="h-tag h-tag-warn" title={signals.keywords.join(', ')}>
                    {signals.keywords.length} spam keyword(s)
                  </span>
                ) : (
                  <span className="h-tag h-tag-safe">Clean wording</span>
                )}
                {signals.urls.length > 0 && (
                  <span className="h-tag h-tag-danger" title={signals.urls.join(', ')}>
                    {signals.urls.length} link(s)
                  </span>
                )}
                {signals.phones.length > 0 && (
                  <span className="h-tag h-tag-info">Phone / shortcode</span>
                )}
                {signals.capsRatio > 40 && (
                  <span className="h-tag h-tag-warn">High caps</span>
                )}
              </div>
            </div>
          )}

          <button
            className="analyze-button"
            onClick={() => handlePredict()}
            disabled={loading || !message.trim()}
          >
            {loading ? (
              <>
                <span className="spinner" />
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <span>Analyze Message</span>
                <IconArrowRight size={16} />
              </>
            )}
          </button>

          {error && (
            <div className="error-banner">
              <IconAlertCircle size={18} />
              <div>
                <strong>Error</strong>
                <p>{error}</p>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Result</h3>
            {result && (
              <button className="text-action-btn" onClick={handleCopy}>
                {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>

          {loading ? (
            <div className="empty-state">
              <div className="scanning-radar">
                <div className="radar-circle circle-1" />
                <div className="radar-circle circle-2" />
                <IconShield size={36} className="radar-icon" />
              </div>
              <h4>Analyzing message...</h4>
            </div>
          ) : result ? (
            <div className="result-body">
              <div className={`verdict-banner ${isSpam ? 'verdict-spam' : 'verdict-ham'}`}>
                <div className="verdict-icon-box">
                  {isSpam ? <IconShieldAlert size={32} /> : <IconShieldCheck size={32} />}
                </div>
                <div className="verdict-text-group">
                  <div className="verdict-title-row">
                    <h2>{isSpam ? 'SPAM' : 'HAM (Safe)'}</h2>
                    <span className="confidence-pill">{result.confidence}% confidence</span>
                  </div>
                  <p>
                    {isSpam
                      ? 'Likely unsolicited advertising, scam, or phishing.'
                      : 'Likely a legitimate personal or service message.'}
                  </p>
                </div>
              </div>

              <div className="prob-box">
                <div className="prob-row">
                  <div className="prob-label-row">
                    <span className="spam-text">Spam Probability</span>
                    <strong className="font-mono spam-text">{result.spam_probability}%</strong>
                  </div>
                  <div className="prob-track">
                    <div className="prob-fill fill-spam" style={{ width: `${result.spam_probability}%` }} />
                  </div>
                </div>

                <div className="prob-row">
                  <div className="prob-label-row">
                    <span className="ham-text">Ham Probability</span>
                    <strong className="font-mono ham-text">{result.ham_probability}%</strong>
                  </div>
                  <div className="prob-track">
                    <div className="prob-fill fill-ham" style={{ width: `${result.ham_probability}%` }} />
                  </div>
                </div>
              </div>

              <div className="meta-stats-grid">
                <div className="meta-card">
                  <span className="meta-card-label">Risk Level</span>
                  <span className={`meta-card-value ${isSpam ? 'spam-text' : 'ham-text'}`}>
                    {isSpam ? (result.confidence > 90 ? 'High' : 'Medium') : 'Low'}
                  </span>
                </div>
                <div className="meta-card">
                  <span className="meta-card-label">Latency</span>
                  <span className="meta-card-value font-mono">
                    {scanLatency ? `${scanLatency} ms` : '--'}
                  </span>
                </div>
              </div>

              <div className={`recommendation-box ${isSpam ? 'rec-spam' : 'rec-ham'}`}>
                <strong>{isSpam ? 'Recommendation:' : 'Status:'}</strong>{' '}
                {isSpam
                  ? 'Avoid clicking links or calling numbers in this message. Block and report the sender.'
                  : 'No spam indicators detected. Safe to read and reply.'}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <div className="placeholder-icon-wrap">
                <IconShield size={38} />
              </div>
              <h4>No message analyzed yet</h4>
              <p>Enter an SMS message on the left or pick a sample above to see the prediction.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
