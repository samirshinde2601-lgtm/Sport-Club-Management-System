import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error('SPORTIFY rendering error:', error); }
  render() {
    if (this.state.failed) return <main className="route-error"><p className="eyebrow">SPORTIFY / SOMETHING WENT WRONG</p><h1>LET’S TRY<br/><em>AGAIN.</em></h1><p>This page could not be displayed. Reload it or return to the SPORTIFY home page.</p><button className="button button-lime" onClick={() => window.location.reload()}>RELOAD PAGE ↗</button> <a className="button button-ghost" href="/">GO HOME ↗</a></main>;
    return this.props.children;
  }
}
