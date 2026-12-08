'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { ApartmentPlan, FloorPlan, HomeDetails, homes } from './plans';

const Scene = dynamic(() => import('./scene'), {
  ssr: false,
  loading: () => <div className="scene-message" role="status">Loading the 3D view…</div>,
});

const towers = ['West', 'East'];
const lighting = [
  { name: 'Day', icon: '☀', angle: -64 },
  { name: 'Sunset', icon: '◐', angle: 0 },
  { name: 'Night', icon: '☾', angle: 64 },
];
const rooms = ['Living + Kitchen', 'Bedroom'];
const levels = Array.from({ length: 18 }, (_, index) => 18 - index);
const floorNumber = (level) => String(level).padStart(2, '0');

function localDate() {
  const date = new Date();
  return [date.getFullYear(), floorNumber(date.getMonth() + 1), floorNumber(date.getDate())].join('-');
}

function LightingDial({ value, onSelect }) {
  const active = lighting.find((preset) => preset.name === value);

  return (
    <div className="lighting-dial" role="group" aria-label="Scene lighting" data-light={value} style={{ '--dial-angle': active.angle + 'deg' }}>
      <div className="dial-face" aria-hidden="true" />
      <div className="dial-needle" aria-hidden="true" />
      <div className="dial-hub" aria-hidden="true" />
      {lighting.map(({ name, icon }) => (
        <label key={name} className={'dial-stop dial-' + name.toLowerCase()}>
          <input type="radio" name="scene-lighting" value={name} checked={name === value}
            onChange={() => onSelect(name)} onClick={() => { if (name === value) onSelect(name); }} />
          <span className="dial-label"><span className="dial-icon" aria-hidden="true">{icon}</span>{name}</span>
        </label>
      ))}
    </div>
  );
}

function Booking({ dialog, residence }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [messageLength, setMessageLength] = useState(0);
  const [minimumDate, setMinimumDate] = useState('');
  const confirmationButton = useRef(null);

  useEffect(() => { setMinimumDate(localDate()); }, []);
  useEffect(() => { if (status?.sent) confirmationButton.current?.focus(); }, [status]);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setStatus(null);
    try {
      const api = process.env.NEXT_PUBLIC_API_URL;
      if (!api) throw new Error('Booking is temporarily unavailable.');
      const response = await fetch(api.replace(/\/$/, '') + '/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), residence }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Unable to send your request. Please try again.');
      form.reset();
      setStatus({ sent: true, message: 'Your request has been sent. Our team will be in touch to confirm your appointment.' });
    } catch (error) {
      setStatus({ sent: false, message: error.message === 'Failed to fetch' ? 'We couldn’t reach the booking service. Please try again.' : error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="booking" aria-labelledby="booking-title" aria-describedby="booking-context" onClick={(event) => {
      if (event.target !== event.currentTarget || busy) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.current.close();
    }}>
      <button className="close" type="button" aria-label="Close booking" onClick={() => dialog.current.close()}>×</button>
      <span className="eyebrow">Private appointments</span>
      <h2 id="booking-title" tabIndex={-1}>Book a viewing</h2>
      <p id="booking-context" className={'booking-context' + (residence ? ' booking-residence' : '')}>{residence || 'Tell us when you’d like to visit.'}</p>
      <form onSubmit={submit} aria-busy={busy} hidden={status?.sent}>
        <div className="form-row form-identity">
          <label>Full name<input name="name" autoComplete="name" placeholder="Your name" required maxLength={100} /></label>
          <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} /></label>
        </div>
        <div className="form-row">
          <label>Phone number<input name="phone" type="tel" autoComplete="tel" placeholder="Your number" required minLength={5} maxLength={30} /></label>
          <label>Preferred date<input name="date" type="date" required min={minimumDate} /></label>
        </div>
        <label>
          <span className="message-label">Message <span className="optional">(optional)</span><span className="character-count" aria-hidden="true">{messageLength} / 2000</span></span>
          <textarea name="message" rows={3} maxLength={2000} placeholder="Anything we should know before your visit?" onChange={(event) => setMessageLength(event.target.value.length)} />
        </label>
        <button className="button primary booking-submit" disabled={busy}>{busy ? 'Sending request…' : 'Request a viewing'}{busy ? <i className="booking-spinner" aria-hidden="true" /> : <span aria-hidden="true">↗</span>}</button>
        {status && !status.sent && <p className="status error" role="status">{status.message}</p>}
      </form>
      {status?.sent && <div className="booking-confirmation enter">
        <div className="confirmation-mark" aria-hidden="true">✓</div>
        <h3>Request received</h3>
        <p className="status success" role="status">{status.message}</p>
        <button ref={confirmationButton} type="button" className="button outline" onClick={() => dialog.current.close()}>Done</button>
      </div>}
    </dialog>
  );
}

export default function Page() {
  const [level, setLevel] = useState(10);
  const [tower, setTower] = useState(0);
  const [step, setStep] = useState('building');
  const [light, setLight] = useState('Sunset');
  const [home, setHome] = useState(homes[0]);
  const [room, setRoom] = useState(rooms[0]);
  const [aboutInView, setAboutInView] = useState(false);
  const [modelMode, setModelMode] = useState(null);
  const [booking, setBooking] = useState({ id: 0, residence: '' });
  const dialog = useRef(null);
  const experience = useRef(null);
  const about = useRef(null);
  const resumeFocus = useRef(false);
  const floor = 'Level ' + floorNumber(level);
  const towerName = towers[tower] + ' Tower';
  const unit = floorNumber(level) + home.id;

  useEffect(() => {
    if (!booking.id || !dialog.current) return;
    dialog.current.showModal();
    dialog.current.querySelector('h2')?.focus({ preventScroll: true });
  }, [booking]);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('enter');
        observer.unobserve(target);
      }
    }, { threshold: .16 });
    document.querySelectorAll('[data-scroll-reveal]').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!about.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      setAboutInView(entry.intersectionRatio >= .6);
    }, { threshold: .6 });
    observer.observe(about.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (resumeFocus.current) {
      experience.current?.focus({ preventScroll: true });
      resumeFocus.current = false;
    }
  }, [step]);

  function book(residence = '') {
    setBooking(({ id }) => ({ id: id + 1, residence }));
  }

  function go(next) {
    if (step !== next) resumeFocus.current = true;
    setStep(next);
    experience.current?.scrollIntoView({ block: 'start' });
  }

  function selectFloor(next, nextTower = tower) {
    setLevel(next);
    setTower(nextTower);
    setModelMode(true);
  }

  const building = step === 'building';
  const tour = step === 'tour';
  const live = modelMode === true;
  const residence = towerName + ', ' + floor + ', Residence ' + unit;

  return (
    <main id="top">
      <header className="site-header">
        <a className="brand" href="#top" onClick={() => go('building')} aria-label="Aurelia home">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>Aurelia<small>Private Residences</small></span>
        </a>
        <nav className="site-nav" aria-label="Main navigation">
          <a className="nav-link" href="#experience" aria-current={aboutInView ? undefined : 'location'} onClick={(event) => { event.preventDefault(); setModelMode(true); go('building'); }}>
            <span className="nav-icon nav-towers" aria-hidden="true" />
            Residences
          </a>
          <a className="nav-link" href="#about" aria-current={aboutInView ? 'location' : undefined}>
            <span className="nav-icon nav-about" aria-hidden="true" />
            About
          </a>
          <button className="nav-link" onClick={() => book()} aria-haspopup="dialog">
            <span className="nav-icon nav-mail" aria-hidden="true" />
            Contact
          </button>
        </nav>
        <button className="button header-button" onClick={() => book()}>Book a viewing <span aria-hidden="true">↗</span></button>
      </header>

      <section id="experience" ref={experience} tabIndex={-1} aria-label="Residence explorer" className={'experience ' + step}>
        {building && <div className={'hero-art' + (live ? ' is-live' : '')} aria-hidden="true" />}
        {(building && modelMode !== null || tour) && <div className={building ? 'scene building-model' + (live ? ' visible' : '') : 'scene'} inert={building && !live}>
          <Scene key={tour ? 'tour' : 'building'} tour={tour} level={level} tower={tower} light={light} room={room} onFloor={selectFloor} />
        </div>}
        {building && <>
          <div className="hero-shade" />
          <div className="hero-layout">
            <div className="hero-copy enter">
              <span className="eyebrow"><i /> Twin-tower residences</span>
              <h1>Life above<br /><em>the ordinary.</em></h1>
              <p>Two sculptural towers. Eighteen levels.<br className="desktop-break" /> A quieter perspective on city living.</p>
              <button className="button primary" onClick={() => setModelMode(!live)}>
                {live ? 'Show architectural rendering' : 'Explore in 3D'} <span aria-hidden="true">{live ? '↶' : '↗'}</span>
              </button>
            </div>

            <aside className="picker enter" aria-label="Choose a floor">
              <div className="picker-heading">
                <span className="eyebrow">Residence finder</span>
                <span className="finder-icon" aria-hidden="true">▥</span>
              </div>
              <h2>Select a floor</h2>
              <div className="tower-switch" aria-label="Towers" style={{ '--tower-index': tower }}>
                {towers.map((name, index) => <button key={name} aria-pressed={tower === index} onClick={() => selectFloor(level, index)}>{name} Tower</button>)}
              </div>
              <div className="levels" aria-label="Floor levels">
                {levels.map((number) => <button key={number} aria-label={'Level ' + number} aria-pressed={level === number} onClick={() => selectFloor(number)}>{floorNumber(number)}</button>)}
              </div>
              <div className="selection">
                <div><small>Selected floor</small><strong className="selection-value" key={floor}>{floor}</strong></div>
                <span>4 residences</span>
              </div>
              <button className="button picker-button" onClick={() => { setHome(homes[0]); go('floor'); }}>View floor plan <span aria-hidden="true">→</span></button>
            </aside>

            <div className="hero-controls">
              <span className="view-hint"><span aria-hidden="true">◎</span> {live ? 'Drag to orbit · Pinch or scroll to zoom' : 'Architectural rendering'}</span>
              <LightingDial value={light} onSelect={(preset) => { setLight(preset); setModelMode(true); }} />
              <a className="discover" href="#about">Discover Aurelia <span aria-hidden="true">↓</span></a>
            </div>
          </div>
        </>}

        {(step === 'floor' || step === 'plan') && <div className="interior-page enter" key={step}>
          <div className="explorer-nav">
            <button className="text-button back" onClick={() => go(step === 'floor' ? 'building' : 'floor')}>← {step === 'floor' ? 'Back to the towers' : 'Back to floor plan'}</button>
            <span>{towerName} <span aria-hidden="true">/</span> {floor}{step === 'plan' && ' / Residence ' + unit}</span>
          </div>
          <div className="explorer-grid">
            <div className="drawing">
              <div className="drawing-title">
                <div><span className="eyebrow">{step === 'floor' ? towerName : home.type}</span><h1>{step === 'floor' ? floor : 'Residence ' + unit}</h1></div>
                <span className="north" aria-label="North is up">↑<small>N</small></span>
              </div>
              {step === 'floor' ? <FloorPlan level={level} home={home} select={setHome} /> : <ApartmentPlan home={home} />}
              <p className="drawing-caption">{step === 'floor' ? 'Select a residence to see its details.' : 'Illustrative layout · Not to scale'}</p>
            </div>
            <aside className="residence-card" aria-label="Apartment details">
              <div className="residence-details" key={unit}><HomeDetails home={home} unit={unit} /></div>
              {step === 'floor'
                ? <button className="button primary" onClick={() => go('plan')}>Open apartment plan <span aria-hidden="true">→</span></button>
                : <>
                  <button className="button primary" onClick={() => { setRoom(rooms[0]); go('tour'); }}>Take the 360° tour <span aria-hidden="true">↗</span></button>
                  <button className="button outline" onClick={() => book(residence)}>Book a viewing <span aria-hidden="true">↗</span></button>
                </>}
            </aside>
          </div>
        </div>}

        {tour && <>
          <div className="tour-heading enter">
            <button className="text-button back" onClick={() => go('plan')}>← Back to apartment plan</button>
            <span className="eyebrow">Residence {unit} / 360° tour</span>
            <h1 className="enter" key={room}>{room}</h1>
          </div>
          <div className="tour-controls">
            <span className="view-hint"><span aria-hidden="true">◎</span> Drag to look around</span>
            <div className="lighting" aria-label="Choose a room">
              {rooms.map((name) => <button key={name} aria-pressed={room === name} onClick={() => setRoom(name)}>{name}</button>)}
            </div>
            <button className="button primary" onClick={() => book(residence)}>Book a viewing ↗</button>
          </div>
        </>}
      </section>

      <section className="project-strip" aria-label="Project at a glance">
        <div><strong>02</strong><span>Residential towers</span></div>
        <div><strong>18</strong><span>Levels per tower</span></div>
        <div><strong>2–3</strong><span>Bedroom residences</span></div>
        <div><strong>360°</strong><span>Interior tours</span></div>
      </section>

      <section id="about" className="about" ref={about}>
        <div data-scroll-reveal><span className="eyebrow"><i /> The Aurelia collection</span><h2>Room to breathe.<br /><em>Space to belong.</em></h2></div>
        <div data-scroll-reveal><p>Landscaped gardens ground two glass-and-bronze towers, where deep balconies and generous living spaces open to the city. Explore the floor that feels right for you, then step inside.</p><button className="button outline" onClick={() => book()}>Arrange a private viewing <span aria-hidden="true">↗</span></button></div>
      </section>
      <footer className="site-footer"><span>Aurelia Private Residences</span><span>Concept development</span><a href="#top">Back to top ↑</a></footer>
      <Booking key={booking.id} dialog={dialog} residence={booking.residence} />
    </main>
  );
}
