import { useEffect, useState } from 'react';
import { ENABLE_SEED_DATA } from '../config/api.js';
import { getDashboardOverview } from '../services/dashboardService.js';

const statDefs = [
  { key: 'totalPlayers', label: 'TOTAL PLAYERS', change: 'playersChange', suffix: ' this month', trend: true },
  { key: 'activeMemberships', label: 'ACTIVE MEMBERSHIPS', change: 'membershipsChange', suffix: ' this month', trend: true },
  { key: 'sportsActivities', label: 'SPORTS ACTIVITIES', change: 'sportsCount', prefix: 'Across ', suffix: ' sports' },
  { key: 'trainingSessions', label: 'TRAINING SESSIONS', change: 'newSessions', prefix: '↗ ', suffix: ' new this week', trend: true },
];

function OverviewStats({ overview }) {
  const [selected, setSelected] = useState(0);
  return <div className="stat-grid">
    {statDefs.map((stat, index) => {
      const value = overview?.[stat.key];
      const secondary = overview?.[stat.change];
      return <button key={stat.key} type="button" className={`stat-card${selected === index ? ' selected' : ''}`} aria-pressed={selected === index} onClick={() => setSelected(index)}>
        <span>{stat.label}</span><strong className={`count-up ${index ? `delay-${['', 'one', 'two', 'three'][index]}` : ''}`}>{value ?? '—'}</strong>
        <small>{secondary == null ? (overview ? 'No update available' : '—') : <>{stat.trend && <i>↗ </i>}{stat.prefix}{secondary}{stat.suffix}</>}</small>
        {index === 0 && <div className="sparkline" aria-hidden="true"><b/><b/><b/><b/><b/><b/><b/><b/><b/></div>}
        {index === 1 && <div className="sparkline alt" aria-hidden="true"><b/><b/><b/><b/><b/><b/><b/><b/><b/></div>}
        {index === 2 && <div className="mini-sports" aria-hidden="true"><span>CR</span><span>FB</span><span>KB</span><span>BD</span></div>}
        {index === 3 && <div className="session-lines" aria-hidden="true"><b/><b/><b/></div>}
      </button>;
    })}
  </div>;
}

export default function ClubOverview() {
  const [state, setState] = useState({ status: 'loading', overview: null, error: '' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading', overview: null, error: '' });
    getDashboardOverview({ signal: controller.signal }).then((overview) => {
      if (!overview || typeof overview !== 'object') throw new Error('The dashboard service returned an invalid response.');
      setState({ status: 'ready', overview, error: '' });
    }).catch((error) => {
      if (error.code === 'ABORTED' || error.name === 'AbortError') return;
      setState({ status: 'error', overview: null, error: error.message || 'Could not load the club overview.' });
    });
    return () => controller.abort();
  }, [attempt]);

  const ready = state.status === 'ready';
  const hasAnyStats = ready && statDefs.some(({ key }) => state.overview[key] !== undefined && state.overview[key] !== null);
  return <div className="dashboard-wrap" aria-busy={state.status === 'loading'}>
    <div className="dashboard-top"><span className="dash-brand">S<span>.</span> CLUB OVERVIEW</span><span className="live-dot">{ENABLE_SEED_DATA ? 'SAMPLE DATA' : 'LIVE DATA'}</span></div>
    <div className="dash-greeting"><div><span>SPORTIFY CLUB</span><h3>Your club at a glance.</h3></div><div className="dash-avatar" aria-hidden="true">S</div></div>
    {state.status === 'loading' ? <p className="overview-message" role="status">Loading club overview…</p> : null}
    {state.status === 'error' ? <div className="overview-message" role="alert"><p>{state.error}</p><button type="button" className="text-link" onClick={() => setAttempt((current) => current + 1)}>TRY AGAIN ↗</button></div> : null}
    {ready && hasAnyStats ? <OverviewStats overview={state.overview}/> : null}
    {ready && !hasAnyStats ? <div className="overview-message" role="status">Your club overview will appear here once your club API has dashboard data.</div> : null}
    {ready && hasAnyStats ? <div className="dash-footer"><span><i/> CLUB OVERVIEW</span><span>{ENABLE_SEED_DATA ? 'DEMO VALUES' : 'FROM CLUB API'}</span></div> : null}
  </div>;
}
