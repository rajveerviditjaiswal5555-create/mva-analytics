import { lazy, Suspense, useEffect, useState } from 'react'
import { MiniBars, MiniTrend } from '../components/FastCharts'
import { useReveal } from '../components/Layout'
import { api } from '../api'
import { useApp } from '../store'
import type { OrbitData } from '../types'
import AnimatedNumber from '../components/AnimatedNumber'
const OrbitScene3D = lazy(() => import('../components/OrbitScene3D'))

const FEATURES = [
  { icon: '◈', title: 'Entrance Analytics', text: 'Analyse registration trends across five academic years with every metric computed directly from the data.' },
  { icon: '⬡', title: 'Geographical Reach', text: 'Understand which states, districts, cities and countries contribute to the academy community.' },
  { icon: '◇', title: 'Future Forecasting', text: 'Validated statistical projections for the next 1, 3, 5 and 10 years — clearly labelled as estimates.' },
  { icon: '⇄', title: 'Scenario Planning', text: 'Compare optimistic, normal and declining growth scenarios with an interactive what-if simulator.' },
  { icon: '✓', title: 'Data Quality Checks', text: 'Automatic validation for missing values, duplicates, invalid dates and impossible figures.' },
  { icon: '⚿', title: 'Role-based Security', text: 'Protected administrative workflows with hashed passwords, audit logs and controlled data access.' },
]

export default function Landing({ onLogin }: { onLogin: () => void }) {
  const { overview: ov } = useApp()
  const [orbit, setOrbit] = useState<OrbitData | null>(null)
  // Defer the heavy WebGL chunk until the browser is idle so text/stats paint instantly.
  const [sceneReady, setSceneReady] = useState(false)
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setSceneReady(true), { timeout: 1200 })
      return () => (window as any).cancelIdleCallback?.(id)
    }
    const id = window.setTimeout(() => setSceneReady(true), 300)
    return () => window.clearTimeout(id)
  }, [])
  useReveal([ov])

  // One request replaces ~26: states/countries plus their districts/cities arrive together.
  useEffect(() => {
    let cancelled = false
    api.orbit().then(data => { if (!cancelled) setOrbit(data) }).catch(() => undefined)
    return () => { cancelled = true }
  }, [])
  const orbitBodies = orbit?.bodies ?? []

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  return (
    <div className="landing or-mode">
      <nav className="lnav">
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <div className="brand-crest">M</div>
          <div className="brand-title">Macro Vision Academy</div>
        </div>
        <div className="lnav-links">
          <button type="button" onClick={() => scrollTo('about')}>About</button>
          <button type="button" onClick={() => scrollTo('reach')}>Student Reach</button>
          <button type="button" onClick={() => scrollTo('growth')}>Growth</button>
          <button type="button" onClick={() => scrollTo('outlook')}>Future Outlook</button>
          <button type="button" onClick={() => scrollTo('contact')}>Contact</button>
        </div>
        <div className="lnav-actions">
          <button className="btn-ghost" onClick={onLogin}>Admin Login</button>
          <button className="btn-gold" onClick={onLogin}>Open Analytics →</button>
        </div>
      </nav>

      <main>
      <header className="hero">
        <div>
          <span className="hero-badge">✦ Burhanpur · Madhya Pradesh · India</span>
          <h1>Student Entrance<br /><em>Analytics &amp; Forecasting</em></h1>
          <p className="lead">
            A data-driven window into five years of entrance registrations at Macro Vision Academy —
            revealing student reach, regional growth and what the future may hold.
          </p>
          <div className="hero-actions">
            <button className="btn btn-gold" onClick={onLogin}>Explore the Dashboard →</button>
            <button className="btn btn-ghost" onClick={() => scrollTo('about')}>Learn about the system</button>
          </div>
          <div className="hero-stats">
            <div><AnimatedNumber value={orbit?.stats.students ?? ov?.total_students ?? 0} /><small>Records analysed</small></div>
            <div><AnimatedNumber value={orbit?.stats.regions ?? ov?.states_count ?? 0} /><small>States &amp; regions</small></div>
            <div><AnimatedNumber value={ov?.countries_count ?? 0} /><small>Countries</small></div>
            <div><AnimatedNumber value={ov?.cities_count ?? 0} /><small>Cities</small></div>
          </div>
        </div>
        <div className="hero-visual">
          {sceneReady && orbit ? (
            <Suspense fallback={<div className="orbit3d-skeleton" role="status" aria-label="Loading 3D visual" />}>
              <OrbitScene3D onSelect={onLogin} orbitBodies={orbitBodies} stats={{
                years: orbit.stats.years,
                students: orbit.stats.students,
                regions: orbit.stats.regions,
              }} />
            </Suspense>
          ) : <div className="orbit3d-skeleton" role="status" aria-label="Preparing 3D visual" />}
        </div>
      </header>

      <section className="landing-section reveal" id="about">
        <div className="section-kicker">About the platform</div>
        <h2>Built for clarity, designed for decisions</h2>
        <p className="intro">
          The Macro Vision Academy Student Entrance Analytics System converts registration data into
          meaningful insight. It answers where students come from, how reach has changed over time and
          how registrations may evolve — using transparent, reproducible statistical methods.
        </p>
        <div className="feature-grid">
          {FEATURES.map((f, i) => (
            <div className="feature reveal" key={f.title} style={{ transitionDelay: `${i * 60}ms` }}>
              <div className="fico">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section alt" id="reach">
        <div className="section-kicker">Student reach</div>
        <h2>Where our students come from</h2>
        <p className="intro">Regional and international presence, shown as aggregated counts. Every figure below is generated from the active dataset.</p>
        <div className="reach-grid reveal">
          <div className="reach-panel">
            <h3 className="card-title">Top states by registrations</h3>
            <p className="card-sub">Share of total selected records</p>
            {ov && <MiniBars data={ov.top_states} max={8} />}
          </div>
          <div className="reach-panel">
            <h3 className="card-title">Country-wise presence</h3>
            <p className="card-sub">Distribution across represented countries</p>
            {ov && <MiniBars data={ov.top_countries} max={8} color="#22d3ee" />}
          </div>
        </div>
      </section>

      <section className="landing-section" id="growth">
        <div className="section-kicker">Five-year growth</div>
        <h2>Registration trend over time</h2>
        <p className="intro">Year-over-year comparison computed as ((current − previous) / previous) × 100.</p>
        <div className="reach-panel reveal" style={{ marginTop: 26 }}>
          {ov && <MiniTrend data={ov.yearly} />}
          <div className="table-wrap" style={{ marginTop: 16 }}>
            <table className="data">
              <thead><tr><th>Year</th><th style={{ textAlign: 'right' }}>Students</th><th style={{ textAlign: 'right' }}>Change</th><th style={{ textAlign: 'right' }}>Growth %</th></tr></thead>
              <tbody>{ov?.yearly.map(y => (
                <tr key={y.year}><td style={{ fontWeight: 700 }}>{y.year}</td><td className="num">{y.students.toLocaleString('en-IN')}</td>
                  <td className="num">{y.change >= 0 ? '+' : ''}{y.change.toLocaleString('en-IN')}</td>
                  <td className="num"><span className={`pill ${y.growth >= 0 ? 'green' : 'red'}`}>{y.growth >= 0 ? '+' : ''}{y.growth}%</span></td></tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="landing-section alt" id="outlook">
        <div className="section-kicker">Future outlook</div>
        <h2>Looking ahead — with honest uncertainty</h2>
        <p className="intro">
          Forecasts use a back-tested linear or exponential trend chosen automatically by predictive accuracy.
          All future values are estimates, never guarantees.
        </p>
        <div className="feature-grid reveal" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))' }}>
          {[
            { y: ov?.forecast.next_year, v: ov?.forecast.next_year_predicted, label: 'Next year' },
            { y: (ov?.forecast.next_year ?? 2026) + 2, v: ov?.forecast.forecast_3y, label: 'In 3 years' },
            { y: (ov?.forecast.next_year ?? 2026) + 4, v: ov?.forecast.forecast_5y, label: 'In 5 years' },
            { y: (ov?.forecast.next_year ?? 2026) + 9, v: ov?.forecast.forecast_10y, label: 'In 10 years' },
          ].map(item => (
            <div className="feature" key={item.label}>
              <div style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 10, letterSpacing: .8 }}>{item.label} · {item.y}</div>
              <div style={{ fontSize: 27, fontWeight: 650, letterSpacing: '-.035em', color: 'var(--ink-900)', marginTop: 6 }}>
                {item.v != null ? <AnimatedNumber value={item.v} /> : '—'}
              </div>
              <div style={{ fontSize: 10, color: 'var(--ink-500)', marginTop: 4 }}>ESTIMATE · {ov?.forecast.method || '—'}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section" style={{ paddingTop: 10 }}>
        <div className="cta-band reveal">
          <h2>Explore the full analytics platform</h2>
          <p>Complete dashboards, geographical analysis, forecasting, simulations, search and secure administration.</p>
          <button className="btn btn-gold" onClick={onLogin}>Open Analytics Dashboard →</button>
        </div>
      </section>

      </main>

      <footer className="footer" id="contact">
        <div className="footer-grid">
          <div>
            <h3>Macro Vision Academy</h3>
            Burhanpur, Madhya Pradesh, India<br />
            Student Entrance Analytics &amp; Forecasting System<br />
            <span style={{ opacity: .85 }}>Public area shows aggregated statistics only.</span>
          </div>
          <div><h3>Platform</h3>Dashboard<br />Geographical Analytics<br />Forecasting &amp; Simulation<br />Data Quality</div>
          <div><h3>Access</h3><button className="btn btn-sm btn-gold" onClick={onLogin}>Administrator Login</button><br /><span style={{ fontSize: 10, opacity: .85, display: 'block', marginTop: 8 }}>Authorised school staff only</span></div>
        </div>
        <div style={{ textAlign: 'center', marginTop: 28, opacity: .85, fontSize: 11 }}>© {new Date().getFullYear()} Macro Vision Academy · Analytics Platform v1.0</div>
      </footer>
    </div>
  )
}
