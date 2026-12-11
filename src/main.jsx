import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import AuthView from './AuthView.jsx';
import ClubOverview from './components/ClubOverview.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { API_BASE_URL, ENABLE_SEED_DATA } from './config/api.js';
import { authService, clearSession, isRememberedSession, persistSession, readSession } from './services/authService.js';

const authRoutes = new Set(['login', 'signup', 'dashboard', 'forgot-password', 'reset-password']);
const homeHashes = new Set(['', 'home', 'players', 'facilities', 'about', 'sports', 'membership', 'players-registration', 'contact', 'privacy-policy', 'terms-conditions']);
function getRouteFromHash() {
  const hash = window.location.hash.slice(1);
  if (hash.includes('access_token=') && hash.includes('type=recovery')) return 'reset-password';
  if (authRoutes.has(hash)) return hash;
  return homeHashes.has(hash) ? 'home' : 'not-found';
}

function NotFoundPage() {
  return <main className="route-error"><p className="eyebrow">SPORTIFY / PAGE NOT FOUND</p><h1>404<br/><em>OUT OF PLAY.</em></h1><p>That page isn’t part of the SPORTIFY website. Head back to the club and find your next game.</p><div className="route-error-actions"><a className="button button-lime" href="/">BACK TO HOME <span>↗</span></a><button className="button button-ghost" onClick={() => window.history.back()}>GO BACK <span>↖</span></button></div></main>;
}

const photo = (id, width = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;
const sports = [
  { number: '01', name: 'CRICKET', desc: 'Find your form. Own the crease.', image: 'photo-1531415074968-036ba1b575da' },
  { number: '02', name: 'FOOTBALL', desc: 'Make space. Play as one.', image: 'photo-1574629810360-7efbbe195018' },
  { number: '03', name: 'KABADDI', desc: 'Strength, speed and strategy.', image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/Players_in_action_during_semi-final_of_PKL_2024_at_Balewadi_Stadium_in_Pune.jpg/960px-Players_in_action_during_semi-final_of_PKL_2024_at_Balewadi_Stadium_in_Pune.jpg' },
  { number: '04', name: 'BADMINTON', desc: 'Quick feet. Clear focus.', image: 'photo-1626224583764-f87db24ac4ea' },
];
const plans = [
  { name: 'BASIC', amount: '999', term: 'MONTHLY', desc: 'A fresh start for your game.', perks: ['Full Club & Sports Facility Access', 'Weekly Group Training Sessions', 'Member Community Access', 'Fitness & Performance Tracking'] },
  { name: 'STANDARD', amount: '2,499', term: 'QUARTERLY', desc: 'More time to find your rhythm.', perks: ['All Basic Membership Benefits', 'Personal Coaching Sessions', 'Priority Sports Court Booking', 'Special Member Events', 'Performance Improvement Guidance'], featured: true },
  { name: 'PREMIUM', amount: '4,999', term: 'YEARLY', desc: 'Make this your year of sport.', perks: ['All Standard Membership Benefits', 'One-to-One Personal Training', 'Customized Fitness & Training Plan', 'Free Tournament Participation', 'Exclusive Premium Member Benefits', 'Priority Access to All Facilities'] },
];
const facilities = ['SPORTS TRAINING', 'PLAYER MANAGEMENT', 'MEMBERSHIP MANAGEMENT', 'TOURNAMENT ACTIVITIES'];

function ContactIcon({ type }) {
  const paths = {
    email: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    phone: <path d="M7 3h10v18H7zM10 18h4"/>,
    location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    hours: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    support: <><path d="M4 13v-2a8 8 0 0 1 16 0v2"/><path d="M4 13h3v6H6a2 2 0 0 1-2-2v-4Zm16 0h-3v6h1a2 2 0 0 0 2-2v-4ZM17 20h-5"/></>,
  };
  return <svg className="contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg>;
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [formStatus, setFormStatus] = useState('');
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [route, setRoute] = useState(getRouteFromHash);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authStatus, setAuthStatus] = useState('');
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    const onHashChange = () => setRoute(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    async function restoreSession() {
      let stored = readSession();
      try {
        if (ENABLE_SEED_DATA || !API_BASE_URL) {
          clearSession();
          stored = null;
        }
        if (stored && stored.refresh_token && stored.expires_at && stored.expires_at * 1000 < Date.now() + 60000) {
          const refreshed = await authService.refresh(stored.refresh_token);
          stored = refreshed.session ?? refreshed;
          persistSession(stored, isRememberedSession());
        }
        if (stored?.access_token) {
          if (mounted) setSession(stored);
          const loadedProfile = await authService.getProfile(stored.access_token);
          if (mounted) setProfile(loadedProfile);
        }
      } catch {
        clearSession();
        if (mounted) { setSession(null); setProfile(null); }
      } finally {
        if (mounted) setAuthReady(true);
      }
    }
    restoreSession();
    return () => { mounted = false; window.removeEventListener('hashchange', onHashChange); };
  }, []);

  useEffect(() => {
    if (authReady && route === 'dashboard' && !session) window.location.hash = 'login';
  }, [authReady, route, session]);

  async function withAuthRequest(action) {
    setAuthBusy(true);
    setAuthStatus('');
    try { await action(); }
    catch (error) {
      if (error.status === 401 && session) {
        clearSession(); setSession(null); setProfile(null);
        setAuthStatus('Your session expired. Please sign in again.');
        window.location.hash = 'login';
      } else setAuthStatus(error.message || 'Something went wrong. Please try again.');
    }
    finally { setAuthBusy(false); }
  }

  function handleLogin(data, remember) {
    return withAuthRequest(async () => {
      const result = await authService.signIn(data.get('email').trim(), data.get('password'));
      const nextSession = result.session ?? result;
      persistSession(nextSession, remember);
      setSession(nextSession);
      setProfile(result.profile ?? await authService.getProfile(nextSession.access_token));
      setAuthStatus('You are signed in.');
      window.location.hash = 'dashboard';
    });
  }

  function handleSignup(data) {
    return withAuthRequest(async () => {
      if (data.get('password') !== data.get('confirm_password')) throw new Error('Passwords do not match.');
      const result = await authService.signUp({
        email: data.get('email').trim(),
        password: data.get('password'),
        profile: { full_name: data.get('full_name').trim(), phone: data.get('phone').trim(), date_of_birth: data.get('date_of_birth'), gender: data.get('gender') || null, membership_plan: data.get('membership_plan') },
      });
      const nextSession = result.session;
      if (nextSession?.access_token) {
        persistSession(nextSession, true);
        setSession(nextSession);
        setProfile(result.profile ?? await authService.getProfile(nextSession.access_token));
        setAuthStatus('Your account has been created. Welcome to SPORTIFY.');
        window.location.hash = 'dashboard';
      } else {
        setAuthStatus(result.message || 'Your account was created. You can now log in.');
        window.location.hash = 'login';
      }
    });
  }

  function handleForgot(data) {
    return withAuthRequest(async () => {
      const redirectTo = `${window.location.origin}${window.location.pathname}#reset-password`;
      await authService.recover(data.get('email').trim(), redirectTo);
      setAuthStatus('If that address has an account, the backend will send a password reset link.');
    });
  }

  function handleReset(data, _remember, recoveryToken) {
    return withAuthRequest(async () => {
      if (!recoveryToken) throw new Error('This reset link is missing or expired. Request a new password reset link.');
      if (data.get('password') !== data.get('confirm_password')) throw new Error('Passwords do not match.');
      await authService.resetPassword(recoveryToken, data.get('password'));
      setAuthStatus('Your password has been updated. You can now log in.');
      window.location.hash = 'login';
    });
  }

  function handleSaveProfile(data) {
    return withAuthRequest(async () => {
      const updated = await authService.updateProfile(session.access_token, { full_name: data.get('full_name').trim(), phone: data.get('phone').trim(), membership_plan: data.get('membership_plan') });
      setProfile(updated.profile ?? updated);
      setAuthStatus('Your account details have been saved.');
    });
  }

  function handleLogout() {
    return withAuthRequest(async () => {
      try { if (session?.access_token) await authService.signOut(session.access_token); }
      finally { clearSession(); setSession(null); setProfile(null); window.location.hash = 'login'; }
    });
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));
      return () => window.removeEventListener('scroll', onScroll);
    }
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));
    return () => {
      window.removeEventListener('scroll', onScroll);
      revealObserver.disconnect();
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);
  const navLinks = [['Home', 'home'], ['Sports', 'sports'], ['Facilities', 'facilities'], ['Membership', 'membership'], ['About', 'about']];
  function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      setFormStatus('Please complete the required fields and check your email address.');
      return;
    }
    const phone = new FormData(form).get('phone')?.toString().trim() ?? '';
    const digitCount = phone.replace(/\D/g, '').length;
    if (phone && (digitCount < 10 || digitCount > 15)) {
      setFormStatus('Please enter a valid phone number with 10 to 15 digits.');
      form.elements.phone.focus();
      return;
    }
    setFormStatus('Your details are valid. This form needs backend integration before enquiries can be submitted. You can contact us directly using the email or phone listed here.');
  }

  return <>
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <a className="brand" href="#home" onClick={closeMenu} aria-label="SPORTIFY home">SPORT<span>IFY</span><i>.</i></a>
      <button className={`menu-toggle${menuOpen ? ' open' : ''}`} type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><span/><span/></button>
      <nav className={menuOpen ? 'nav-open' : ''} aria-label="Main navigation">
        {navLinks.map(([label, id]) => <a href={`#${id}`} key={id} onClick={closeMenu}>{label}</a>)}
        <a className="sign-in" href="#login" onClick={closeMenu}>LOGIN</a>
        <a className="nav-signup" href="#signup" onClick={closeMenu}>SIGN UP</a>
        <a className="nav-join" href="#membership" onClick={closeMenu}>JOIN SPORTIFY <span>↗</span></a>
      </nav>
    </header>

    {!['/', '/index.html'].includes(window.location.pathname) ? <NotFoundPage/> : route === 'not-found' ? <NotFoundPage/> : route === 'home' ? <main>
      <section className="hero" id="home">
        <div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-cross">✳</div>
        <div className="hero-content">
          <p className="eyebrow dark-eyebrow"><span/> THE HOME OF YOUR NEXT BIG MOMENT</p>
          <h1><span className="hero-line">LET’S PLAY</span><span className="hero-line hero-line-two">MAKE IT HAPPEN.</span></h1>
          <p className="hero-tagline">YOUR GAME. YOUR PASSION. YOUR CLUB.</p>
          <p className="hero-description">Bring your sporting passion to life with professional facilities, player management and exciting sports activities.</p>
          <div className="hero-actions"><a className="button button-dark" href="#sports">EXPLORE SPORTS <span>↗</span></a><a className="button button-ghost" href="#membership">JOIN OUR CLUB <span>↗</span></a></div>
        </div>
        <div className="hero-bottom"><span>EST. FOR THE LOVE OF SPORT</span><span>18° 31′ N &nbsp; / &nbsp; 73° 51′ E</span><a href="#about">SCROLL TO EXPLORE ↓</a></div>
      </section>

      <section className="club-section section-pad reveal" id="players">
        <div className="club-title"><p className="eyebrow"><span className="section-number">01</span> / CLUB MANAGEMENT, MADE HUMAN</p><h2>BEHIND EVERY<br/>GREAT PLAYER<br/>IS A GREAT<br/><em><span className="script-accent">SPORTS CLUB.</span></em></h2><a className="text-link" href="#about">MEET YOUR CLUB <span>↗</span></a></div>
        <ClubOverview />
        <div className="club-caption">ONE CLUB. EVERY PLAYER. ALL IN SYNC.</div>
      </section>

      <section className="facilities-section section-pad reveal" id="facilities">
        <div className="facilities-mark">S<span>✳</span></div>
        <div className="facilities-heading"><p className="eyebrow"><span className="section-number">02</span> / THE SPORTIFY STANDARD</p><h2>EVERY DETAIL,<br/><em>IN GOOD HANDS.</em></h2><p>More time for the game. Less time sorting out the details.</p></div>
        <div className="facility-list">{facilities.map((item, i) => <a href={i === 0 ? '#sports' : i === 1 ? '#players' : i === 2 ? '#membership' : '#sports'} className="facility-row" key={item}><span className="facility-number">0{i + 1}</span><strong>{item}</strong><span className="facility-arrow">↗</span></a>)}</div>
      </section>

      <section className="editorial reveal" id="about">
        <div className="editorial-image"><img src={photo('photo-1517836357463-d25dfeac3438', 1400)} alt="Athlete building strength during a training session" loading="lazy"/><span className="image-label">TRAIN WITH INTENTION — PLAY WITH JOY</span><span className="image-index">S / 01</span></div>
        <div className="editorial-copy"><p className="eyebrow"><span className="section-number">03</span> / A CLUB THAT MOVES WITH YOU</p><h2>A THOUGHTFUL<br/>PLAN MAKES<br/>SPACE FOR<br/><em>THE GAME.</em></h2><p>A well-managed sports club brings players, coaches, facilities and activities together. SPORTIFY gives your community room to focus on what matters: showing up, getting better and enjoying the game.</p><a className="button button-lime" href="#facilities">EXPLORE OUR FACILITIES <span>↗</span></a><div className="editorial-note">GOOD SPORT IS BUILT<br/>ON GOOD PEOPLE.</div></div>
      </section>

      <section className="sports-section section-pad reveal" id="sports">
        <div className="sports-head"><div><p className="eyebrow dark-eyebrow"><span className="section-number">04</span> / FIND YOUR GAME</p><h2>MADE FOR THE<br/><span>SPORTS THAT MATTER.</span></h2></div><p>Four ways to move, compete and connect.<br/>Your next favourite game starts here.</p></div>
        <div className="sports-grid">{sports.map((sport) => <article className="sport-card" key={sport.name}><img className={sport.name === 'KABADDI' ? 'kabaddi-image' : ''} src={sport.name === 'KABADDI' ? sport.image : photo(sport.image, 900)} alt={`${sport.name.toLowerCase()} players in action`} loading="lazy"/><div className="sport-shade"/><div className="sport-card-top"><span className="sport-number">{sport.number}</span><span className="sport-round-arrow">↗</span></div><div className="sport-card-copy"><h3>{sport.name}</h3><p>{sport.desc}</p></div><a className="sport-card-hitarea" href="#contact" aria-label={`Ask about ${sport.name}`}/>{sport.name === 'KABADDI' && <div className="sport-photo-credit"><a href="https://commons.wikimedia.org/wiki/File:Players_in_action_during_semi-final_of_PKL_2024_at_Balewadi_Stadium_in_Pune.jpg" target="_blank" rel="noreferrer">Photo: DesiBoy101</a><span>·</span><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></div>}</article>)}</div>
        <div className="sports-foot"><span>PLAY YOUR WAY. FIND YOUR PEOPLE.</span><a href="#membership">SEE MEMBERSHIP OPTIONS ↗</a></div>
      </section>

      <section className="membership-section section-pad reveal" id="membership">
        <div className="membership-heading"><div><p className="eyebrow"><span className="section-number">05</span> / YOUR PLACE IN THE CLUB</p><h2>FIND YOUR<br/><em>PLACE IN THE CLUB.</em></h2></div><p>Choose your rhythm. We’ll help you<br/>make every session count.</p></div>
        <div className="plans-grid">{plans.map((plan, i) => <article className={`plan-card${plan.featured ? ' featured' : ''}${selectedPlan === plan.name ? ' selected' : ''}`} key={plan.name} onClick={() => setSelectedPlan(plan.name)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedPlan(plan.name); } }} tabIndex={0} role="button" aria-pressed={selectedPlan === plan.name} aria-label={`Select ${plan.name} membership`}><div className="plan-card-head"><span>0{i + 1} / MEMBERSHIP</span>{plan.featured && <b>MEMBER FAVOURITE ✳</b>}</div><h3>{plan.name}</h3><p className="plan-desc">{plan.desc}</p><div className="price"><span>₹</span>{plan.amount}<small> / {plan.term}</small></div><div className="plan-rule"/><ul>{plan.perks.map((perk) => <li key={perk}><span>+</span>{perk}</li>)}</ul><a className={plan.featured ? 'button button-lime' : 'button button-outline'} href="#contact">CHOOSE {plan.name} <span>↗</span></a></article>)}</div>
        <p className="plan-footnote">NEED HELP PICKING A PLAN? <a href="#contact">TALK TO OUR TEAM ↗</a></p>
      </section>

      <section className="players-band reveal" id="players-registration"><div className="players-photo"><img className="players-team-image" src={photo('photo-1751394220229-9a23c9ed6a75', 1400)} alt="Soccer teammates huddle with their coach before a match" loading="lazy"/><span>EVERY PLAYER HAS A PLACE HERE.</span></div><div className="players-copy"><p className="eyebrow"><span className="section-number">06</span> / YOUR NEXT CHAPTER STARTS HERE</p><h2>SHOW UP.<br/>FIND YOUR<br/><em>TEAM.</em></h2><p>Meet your people, join a training session and take the next step in your game.</p><a className="button button-dark" href="#contact">REGISTER AS A PLAYER <span>↗</span></a></div></section>

      <section className="contact-section section-pad reveal" id="contact">
        <div className="contact-copy">
          <p className="eyebrow"><span className="section-number">07</span> / START A CONVERSATION</p>
          <h2>GOOD GAMES<br/>START WITH<br/><em>HELLO.</em></h2>
          <p>Have questions about memberships, sports facilities, training sessions, or events? Get in touch with our team. We’re here to help you find the perfect place to play, train, and grow.</p>
          <div className="contact-details">
            <a className="contact-detail" href="mailto:sportifyclub@gmail.com"><ContactIcon type="email"/><span className="contact-detail-copy"><small>EMAIL</small>sportifyclub@gmail.com</span></a>
            <a className="contact-detail" href="tel:+919876543210"><ContactIcon type="phone"/><span className="contact-detail-copy"><small>PHONE</small>+91 9876543210</span></a>
            <div className="contact-detail"><ContactIcon type="location"/><span className="contact-detail-copy"><small>LOCATION</small>Visit your local SPORTIFY sports club.</span></div>
            <div className="contact-detail"><ContactIcon type="hours"/><span className="contact-detail-copy"><small>WORKING HOURS</small>Monday – Saturday: 6:00 AM – 10:00 PM<br/>Sunday: 7:00 AM – 8:00 PM</span></div>
            <div className="contact-detail"><ContactIcon type="support"/><span className="contact-detail-copy"><small>SUPPORT</small>Membership Assistance | Training Enquiries | Facility Booking</span></div>
          </div>
        </div>
        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          <div className="form-heading"><span>DROP US A LINE</span><span>✳</span></div>
          <label htmlFor="contact-name">FULL NAME</label><input id="contact-name" name="name" placeholder="Enter your full name" autoComplete="name" required onChange={() => setFormStatus('')}/>
          <label htmlFor="contact-email">EMAIL ADDRESS</label><input id="contact-email" name="email" type="email" placeholder="Enter your email address" autoComplete="email" required onChange={() => setFormStatus('')}/>
          <label htmlFor="contact-phone">PHONE NUMBER <span className="optional-label">OPTIONAL</span></label><input id="contact-phone" name="phone" type="tel" inputMode="tel" placeholder="Enter your phone number" autoComplete="tel" pattern="[+0-9() -]{10,20}" onChange={() => setFormStatus('')}/>
          <label htmlFor="contact-interest">SELECT YOUR INTEREST</label><select id="contact-interest" name="interest" defaultValue="" required onChange={() => setFormStatus('')}><option value="" disabled>Select an interest</option><option>Membership Plans</option><option>Sports Facilities</option><option>Training Sessions</option><option>Tournament Registration</option><option>General Enquiry</option></select>
          <label htmlFor="contact-sport">PREFERRED SPORT</label><select id="contact-sport" name="sport" defaultValue="" required onChange={() => setFormStatus('')}><option value="" disabled>Select a sport</option><option>Cricket</option><option>Football</option><option>Badminton</option><option>Basketball</option><option>Tennis</option><option>Gym & Fitness</option><option>Other</option></select>
          <label htmlFor="contact-message">YOUR MESSAGE</label><textarea id="contact-message" name="message" rows="3" placeholder="Tell us how we can help you..." required onChange={() => setFormStatus('')}/>
          <button className="button button-lime" type="submit">SEND YOUR MESSAGE <span>→</span></button>
          <p className="form-message" role="status" aria-live="polite">{formStatus}</p>
        </form>
      </section>
    </main> : route === 'dashboard' && !authReady ? <main className="auth-page"><div className="auth-card" role="status">Checking your SPORTIFY session…</div></main> : <AuthView route={route} session={session} profile={profile} busy={authBusy} status={authStatus} authEnabled={!ENABLE_SEED_DATA && Boolean(API_BASE_URL)} seedMode={ENABLE_SEED_DATA} onLogin={handleLogin} onSignup={handleSignup} onForgot={handleForgot} onReset={handleReset} onLogout={handleLogout} onSaveProfile={handleSaveProfile}/>}

    <footer className="site-footer">
      <div className="footer-top"><a className="brand" href="#home">SPORT<span>IFY</span><i>.</i></a><p>GOOD GAMES START WITH<br/>A GREAT COMMUNITY.</p><a className="back-top" href="#home">BACK TO TOP <span>↑</span></a></div>
      <div className="footer-links">
        <div><span>EXPLORE</span><a href="#home">Home</a><a href="#about">About Us</a><a href="#sports">Sports</a><a href="#facilities">Facilities</a><a href="#membership">Membership</a><a href="#contact">Contact Us</a></div>
        <div><span>OUR SPORTS</span><a href="#sports">Cricket</a><a href="#sports">Football</a><a href="#sports">Kabaddi</a><a href="#sports">Badminton</a><a href="#sports">Basketball</a><a href="#sports">Tennis</a><a href="#sports">Gym & Fitness</a></div>
        <div><span>THE CLUB</span><a href="#membership">Membership Plans</a><a href="#players-registration">Player Registration</a><a href="#facilities">Training Programs</a><a href="#facilities">Club Facilities</a><a href="#players">Club Management</a><a href="#membership">Member Benefits</a></div>
        <div className="footer-contact-col"><span>SAY HELLO</span><a className="footer-contact-row" href="mailto:sportifyclub@gmail.com"><ContactIcon type="email"/><span><small>EMAIL</small>sportifyclub@gmail.com</span></a><a className="footer-contact-row" href="tel:+919876543210"><ContactIcon type="phone"/><span><small>PHONE</small>+91 9876543210</span></a><div className="footer-contact-row"><ContactIcon type="location"/><span><small>LOCATION</small>Visit your local SPORTIFY sports club.</span></div><div className="footer-contact-row"><ContactIcon type="hours"/><span><small>WORKING HOURS</small>Monday – Saturday: 6:00 AM – 10:00 PM<br/>Sunday: 7:00 AM – 8:00 PM</span></div></div>
      </div>
      <div className="footer-social"><span>FOLLOW US</span><div className="social-items">
        <span className="social-item" aria-label="Instagram account link not configured" title="SPORTIFY Instagram link not configured"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle className="social-dot" cx="18" cy="6" r="1"/></svg>Instagram</span>
        <span className="social-item" aria-label="Facebook account link not configured" title="SPORTIFY Facebook link not configured"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 21v-8h3l.5-4H14V7c0-1.2.4-2 2-2h2V1.4C17.3 1.2 16.4 1 15.1 1 11.8 1 10 3 10 6.6V9H7v4h3v8z"/></svg>Facebook</span>
        <span className="social-item" aria-label="YouTube account link not configured" title="SPORTIFY YouTube link not configured"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 7.2a2.8 2.8 0 0 0-2-2C18.3 4.7 12 4.7 12 4.7s-6.3 0-8 .5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 1.5 12 29 29 0 0 0 2 16.8a2.8 2.8 0 0 0 2 2c1.7.5 8 .5 8 .5s6.3 0 8-.5a2.8 2.8 0 0 0 2-2 29 29 0 0 0 .5-4.8 29 29 0 0 0-.5-4.8Z"/><path className="social-play" d="m10 9 5 3-5 3z"/></svg>YouTube</span>
        <span className="social-item" aria-label="LinkedIn account link not configured" title="SPORTIFY LinkedIn link not configured"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3 9h4v12H3zM9 9h4v1.7A4.3 4.3 0 0 1 17 8.5c3.2 0 4 2.1 4 5V21h-4v-6.6c0-1.6-.1-2.9-1.9-2.9s-2.1 1.4-2.1 2.8V21H9z"/></svg>LinkedIn</span>
      </div></div>
      <div className="footer-bottom"><span className="footer-copyright">© 2026 SPORTIFY. ALL RIGHTS RESERVED.</span><span className="footer-credit">DESIGNED &amp; DEVELOPED BY <strong>SAMIR SHINDE.</strong></span><div className="footer-legal-links"><a href="#privacy-policy" onClick={(event)=>{event.preventDefault();document.getElementById('privacy-dialog').showModal();}}>Privacy Policy</a><a href="#terms-conditions" onClick={(event)=>{event.preventDefault();document.getElementById('terms-dialog').showModal();}}>Terms &amp; Conditions</a></div></div>
      <dialog className="legal-dialog" id="privacy-dialog"><form method="dialog"><button className="legal-close" aria-label="Close">×</button></form><p className="eyebrow">SPORTIFY / PRIVACY</p><h2>Privacy Policy</h2><p>SPORTIFY uses the details you provide to manage your member account and respond to enquiries. Account authentication and profile storage are handled by the configured backend when connected. Do not submit sensitive personal information through the enquiry form.</p><a href="mailto:sportifyclub@gmail.com">Questions? Contact SPORTIFY</a></dialog>
      <dialog className="legal-dialog" id="terms-dialog"><form method="dialog"><button className="legal-close" aria-label="Close">×</button></form><p className="eyebrow">SPORTIFY / MEMBERSHIP</p><h2>Terms &amp; Conditions</h2><p>Membership selections on this site are enquiries and do not process payment or activate a paid membership. Membership access and facility use must be confirmed directly with SPORTIFY. Use your account details responsibly and contact the club if your information needs updating.</p><a href="mailto:sportifyclub@gmail.com">Questions? Contact SPORTIFY</a></dialog>
    </footer>
  </>;
}

createRoot(document.getElementById('root')).render(<ErrorBoundary><App/></ErrorBoundary>);

