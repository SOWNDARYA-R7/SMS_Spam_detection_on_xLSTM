import {
  IconShield,
  IconActivity,
  IconHistory,
  IconSun,
  IconMoon,
  IconZap
} from './Icons';

const TABS = [
  { id: 'inspector', label: 'Live Inspector', icon: IconShield },
  { id: 'batch', label: 'Batch Scanner', icon: IconZap },
  { id: 'history', label: 'History', icon: IconHistory }
];

export default function Header({
  activeTab,
  setActiveTab,
  theme,
  setTheme,
  latency,
  historyCount = 0
}) {
  return (
    <header className="dashboard-header">
      <div className="header-top">
        <div className="brand-group">
          <div className="brand-icon-wrap">
            <IconShield size={22} />
          </div>
          <div className="brand-text">
            <h1>xLSTM Sentinel</h1>
            <p>SMS Spam Detection Dashboard</p>
          </div>
        </div>

        <div className="header-telemetry">
          <div className="telemetry-pill">
            <IconActivity size={14} className="telemetry-icon" />
            <span className="telemetry-label">Latency:</span>
            <span className="telemetry-val">{latency ? `${latency}ms` : '--'}</span>
          </div>

          <button
            className="theme-toggle-btn"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <IconSun size={17} /> : <IconMoon size={17} />}
          </button>
        </div>
      </div>

      <nav className="dashboard-nav">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`nav-tab-btn ${activeTab === id ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={16} />
            <span>{label}</span>
            {id === 'history' && historyCount > 0 && (
              <span className="tab-badge">{historyCount}</span>
            )}
          </button>
        ))}
      </nav>
    </header>
  );
}
