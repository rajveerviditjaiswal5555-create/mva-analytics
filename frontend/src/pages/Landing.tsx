import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { MiniBars, MiniTrend } from '../components/FastCharts'
import { useReveal } from '../components/Layout'
import { api } from '../api'
import type { OrbitData } from '../types'
import AnimatedNumber from '../components/AnimatedNumber'
import CopperCanvas from '../components/CopperCanvas'
const OrbitScene3D = lazy(() => import('../components/OrbitScene3D'))

const CHECKS = [
  'Every metric is computed live from the active dataset — nothing hard-coded.',
  'Validated forecasts for the next 1, 3, 5 and 10 years, clearly labelled as estimates.',
  'Geography, performance, data-quality and scenario tools in one secure platform.',
  'Role-based access with hashed passwords and a full audit trail.',
]

const GALLERY = [
  { src: '/images/science-lab.webp', title: 'Science in Action', sub: 'Hands-on learning in our laboratories' },
  { src: '/images/robotics.webp', title: 'Robotics & Innovation', sub: 'Building the future, one robot at a time' },
  { src: '/images/art-class.webp', title: 'Art & Creativity', sub: 'Sketching and self-expression' },
  { src: '/images/physics-lab.webp', title: 'Physics in Action', sub: 'Learning by doing, with our mentors' },
  { src: '/images/building-front.webp', title: 'The Main Campus', sub: 'Burhanpur, Madhya Pradesh' },
  { src: '/images/comp-lab.webp', title: 'Computer Labs', sub: 'Modern workstations for every learner' },
]

export default function Landing({ onLogin }: { onLogin: () => void }) {
  const [orbit, setOrbit] = useState<OrbitData | null>(null)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [intro, setIntro] = useState(true)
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
  useReveal([orbit])

  // One request feeds both the 3D scene and every section below it.
  useEffect(() => {
    let cancelled = false
    api.orbit().then(data => { if (!cancelled) setOrbit(data) }).catch(() => undefined)
    return () => { cancelled = true }
  }, [])
  const orbitBodies = orbit?.bodies ?? []

  // JavaScript letter-stagger reveal for the hero's copper-gradient word.
  useEffect(() => {
    const em = document.querySelector<HTMLElement>('.rm-hero h1 em')
    if (!em || em.dataset.split) return
    em.dataset.split = '1'
    const text = em.textContent || ''
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    em.textContent = ''
    ;[...text].forEach((ch, i) => {
      const s = document.createElement('span')
      s.textContent = ch
      s.style.display = 'inline-block'
      s.style.opacity = '0'
      s.style.transform = 'translateY(16px)'
      s.style.transition = `opacity .55s ease ${0.3 + i * 0.05}s, transform .55s cubic-bezier(.2,.8,.2,1) ${0.3 + i * 0.05}s`
      em.appendChild(s)
      requestAnimationFrame(() => requestAnimationFrame(() => {
        s.style.opacity = '1'; s.style.transform = 'translateY(0)'
        // Clear transform/transition afterwards: transformed inline-blocks break
        // the parent's background-clip:text gradient in Chromium.
        window.setTimeout(() => {
          s.style.transition = 'none'; s.style.transform = ''; s.style.opacity = ''
        }, 1700 + i * 50)
      }))
    })
  }, [])

  // JavaScript scroll-progress bar (copper) pinned to the top of the landing page.
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.rm-progress')
    if (!bar) return
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight
        bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // JavaScript parallax: copper particle layer drifts slower than scroll.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const c = document.querySelector<HTMLElement>('.copper-canvas')
        if (c && window.scrollY < window.innerHeight) {
          c.style.transform = `translateY(${window.scrollY * 0.18}px)`
        }
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // JavaScript spark burst when primary buttons are clicked.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (!t.closest('.btn-gold, .btn-primary')) return
      for (let i = 0; i < 10; i++) {
        const s = document.createElement('span')
        s.className = 'spark-particle'
        const ang = (i / 10) * Math.PI * 2 + Math.random() * 0.4
        const dist = 34 + Math.random() * 40
        s.style.setProperty('--dx', `${Math.cos(ang) * dist}px`)
        s.style.setProperty('--dy', `${Math.sin(ang) * dist}px`)
        s.style.left = `${e.clientX}px`
        s.style.top = `${e.clientY}px`
        document.body.appendChild(s)
        window.setTimeout(() => s.remove(), 750)
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  // JavaScript magnetic pull on hero buttons (subtle attraction to cursor).
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const btns = [...document.querySelectorAll<HTMLElement>('.rm-hero .btn')]
    const cleanups: Array<() => void> = []
    btns.forEach(btn => {
      const onMove = (e: MouseEvent) => {
        const r = btn.getBoundingClientRect()
        const dx = e.clientX - (r.left + r.width / 2)
        const dy = e.clientY - (r.top + r.height / 2)
        btn.style.transition = 'transform .18s ease-out'
        btn.style.transform = `translate(${dx * 0.08}px, ${dy * 0.12}px)`
      }
      const onLeave = () => {
        btn.style.transition = 'transform .4s cubic-bezier(.2,.8,.2,1)'
        btn.style.transform = ''
      }
      btn.addEventListener('mousemove', onMove)
      btn.addEventListener('mouseleave', onLeave)
      cleanups.push(() => {
        btn.removeEventListener('mousemove', onMove)
        btn.removeEventListener('mouseleave', onLeave)
      })
    })
    return () => cleanups.forEach(fn => fn())
  }, [])

  // JavaScript cursor trail: tiny golden sparks drifting from the pointer.
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let last = 0
    const dots: HTMLElement[] = []
    const onMove = (e: PointerEvent) => {
      const now = performance.now()
      if (now - last < 45 || document.hidden) return
      last = now
      const s = document.createElement('span')
      s.className = 'trail-dot'
      s.style.left = `${e.clientX}px`
      s.style.top = `${e.clientY}px`
      s.style.setProperty('--dx', `${(Math.random() - 0.5) * 26}px`)
      document.body.appendChild(s)
      dots.push(s)
      if (dots.length > 22) dots.shift()?.remove()
      window.setTimeout(() => {
        s.remove()
        const i = dots.indexOf(s)
        if (i >= 0) dots.splice(i, 1)
      }, 720)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      dots.forEach(d => d.remove())
    }
  }, [])

  // JavaScript scroll parallax inside gallery cards.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const update = () => {
      raf = 0
      const vh = window.innerHeight
      document.querySelectorAll<HTMLElement>('.rm-card').forEach(card => {
        const r = card.getBoundingClientRect()
        if (r.bottom < -80 || r.top > vh + 80) return
        const p = (r.top + r.height / 2 - vh / 2) / vh
        card.style.setProperty('--py', `${(-p * 14).toFixed(1)}px`)
      })
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    window.addEventListener('scroll', onScroll, { passive: true })
    update()
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  // JavaScript custom cursor: gold dot + lagging ring that grows over interactive elements.
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const dot = document.querySelector<HTMLElement>('.cursor-dot')
    const ring = document.querySelector<HTMLElement>('.cursor-ring')
    if (!dot || !ring) return
    let tx = -100, ty = -100, dx = tx, dy = ty, rx = tx, ry = ty, raf = 0, running = false
    const loop = () => {
      dx += (tx - dx) * 0.35; dy += (ty - dy) * 0.35
      rx += (tx - rx) * 0.16; ry += (ty - ry) * 0.16
      dot.style.transform = `translate(${dx}px, ${dy}px)`
      ring.style.transform = `translate(${rx}px, ${ry}px)`
      raf = requestAnimationFrame(loop)
    }
    const onMove = (e: PointerEvent) => {
      tx = e.clientX; ty = e.clientY
      if (!running) { running = true; raf = requestAnimationFrame(loop) }
      const t = e.target as HTMLElement | null
      ring.classList.toggle('grow', !!t?.closest?.('a, button, .rm-card, [role="button"]'))
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf) }
  }, [])

  // JavaScript tilt interaction on gallery cards (mouse-follow 3D).
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cards = [...document.querySelectorAll<HTMLElement>('.rm-card, .rm-outlook-card')]
    const cleanups: Array<() => void> = []
    cards.forEach(card => {
      const onMove = (e: MouseEvent) => {
        const r = card.getBoundingClientRect()
        const px = (e.clientX - r.left) / r.width - 0.5
        const py = (e.clientY - r.top) / r.height - 0.5
        const max = card.classList.contains('rm-card') ? 7 : 4
        card.style.transition = 'transform .12s ease-out'
        card.style.transform = `perspective(900px) rotateY(${px * max}deg) rotateX(${-py * max}deg) scale(1.02)`
      }
      const onLeave = () => {
        card.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1)'
        card.style.transform = ''
      }
      card.addEventListener('mousemove', onMove)
      card.addEventListener('mouseleave', onLeave)
      cleanups.push(() => {
        card.removeEventListener('mousemove', onMove)
        card.removeEventListener('mouseleave', onLeave)
      })
    })
    return () => cleanups.forEach(fn => fn())
  }, [])

  // Intro loader (Continuance-style "synchronizing" flash, ~1.5s).
  useEffect(() => {
    const id = window.setTimeout(() => setIntro(false), 1500)
    return () => window.clearTimeout(id)
  }, [])

  // Scramble-decode effect on section titles when they scroll into view.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const els = [...document.querySelectorAll<HTMLElement>('.rm-title')]
    const chars = '!<>-_\\/[]{}=+*^?#01'
    const scramble = (el: HTMLElement) => {
      const final = el.dataset.final || el.textContent || ''
      const start = performance.now()
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / 750)
        const reveal = Math.floor(p * final.length)
        el.textContent = final.split('').map((ch, i) => (i < reveal || ch === ' ' ? ch : chars[Math.floor(Math.random() * chars.length)])).join('')
        if (p < 1) requestAnimationFrame(tick)
        else el.textContent = final
      }
      requestAnimationFrame(tick)
    }
    els.forEach(el => { el.dataset.final = el.textContent || '' })
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { scramble(en.target as HTMLElement); io.unobserve(en.target) }
      })
    }, { threshold: 0.4 })
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  // Lightbox keyboard controls (Esc / arrows).
  useEffect(() => {
    if (lightbox === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null)
      if (e.key === 'ArrowRight') setLightbox((lightbox + 1) % GALLERY.length)
      if (e.key === 'ArrowLeft') setLightbox((lightbox - 1 + GALLERY.length) % GALLERY.length)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [lightbox])

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  const glowRef = useRef<HTMLDivElement>(null)

  // JavaScript cursor glow: a soft copper light that follows the pointer.
  useEffect(() => {
    const el = glowRef.current
    if (!el || window.matchMedia('(hover: none)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.style.display = 'none'; return }
    let tx = window.innerWidth / 2, ty = window.innerHeight / 3
    let x = tx, y = ty, raf = 0, started = false
    const loop = () => {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08
      el.style.transform = `translate(${x - 260}px, ${y - 260}px)`
      raf = requestAnimationFrame(loop)
    }
    const onMove = (e: PointerEvent) => {
      tx = e.clientX; ty = e.clientY
      if (!started) { started = true; raf = requestAnimationFrame(loop) }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf) }
  }, [])

  return (
    <div className="rm">
      <a className="skip-link" href="#main">Skip to main content</a>
      <div className="rm-glow" ref={glowRef} aria-hidden="true" />
      <div className="rm-progress" aria-hidden="true" />
      <div className="cursor-dot" aria-hidden="true" />
      <div className="cursor-ring" aria-hidden="true" />
      {intro && (
        <div className="rm-intro" aria-hidden="true">
          <div className="rm-intro-in"><span className="rm-intro-dot" />Synchronizing<span className="rm-intro-blocks">▮▮▮▯▯</span></div>
        </div>
      )}
      <nav className="rm-nav">
        <img className="brand-logo" src="/images/logo-white.webp" alt="Macro Vision Academy" width={144} height={54} />
        <div className="rm-links">
          <button type="button" onClick={() => scrollTo('about')}>About</button>
          <button type="button" onClick={() => scrollTo('campus')}>Campus Life</button>
          <button type="button" onClick={() => scrollTo('universe')}>Data Universe</button>
          <button type="button" onClick={() => scrollTo('reach')}>Student Reach</button>
          <button type="button" onClick={() => scrollTo('growth')}>Growth</button>
          <button type="button" onClick={() => scrollTo('outlook')}>Future Outlook</button>
        </div>
        <div className="rm-nav-actions">
          <button className="btn btn-ghost" onClick={onLogin}>Admin Login</button>
          <button className="btn btn-gold" onClick={onLogin}>Open Analytics →</button>
        </div>
      </nav>

      <main id="main">
        <header className="rm-hero">
          <CopperCanvas />
          <span className="rm-orb orb-a" aria-hidden="true" />
          <span className="rm-orb orb-b" aria-hidden="true" />
          <div className="rm-corner rm-corner-tr" aria-hidden="true">MVA.SYS — Live Sync<br />SEC.01 / Overview</div>
          <div className="rm-corner rm-corner-bl" aria-hidden="true"><span className="barcode on-dark" />Log 2026 · Burhanpur · MP</div>
          <div className="rm-hero-in">
            <span className="rm-badge">✦ Burhanpur · Madhya Pradesh · India</span>
            <h1>Where Ambition Meets <em>Achievement</em></h1>
            <p className="rm-lead">
              A data-driven window into five years of entrance registrations at Macro Vision
              Academy — revealing student reach, regional growth and what the future may hold.
            </p>
            <div className="rm-hero-actions">
              <button className="btn btn-gold" onClick={onLogin}>Explore the Dashboard →</button>
              <button className="btn btn-ghost" onClick={() => scrollTo('campus')}>See Campus Life</button>
            </div>
            <div className="rm-stats">
              <div className="rm-stat"><b><AnimatedNumber value={orbit?.stats.students ?? 0} /></b><small>Records analysed</small></div>
              <div className="rm-stat"><b><AnimatedNumber value={orbit?.stats.regions ?? 0} /></b><small>States &amp; regions</small></div>
              <div className="rm-stat"><b><AnimatedNumber value={orbit?.stats.countries ?? 0} /></b><small>Countries</small></div>
              <div className="rm-stat"><b><AnimatedNumber value={orbit?.stats.cities ?? 0} /></b><small>Cities</small></div>
            </div>
          </div>
        </header>

        <div className="rm-strip" aria-label="Academy highlights">
          <div className="rm-marquee">
            {['CBSE Residential School', '25 Years of Excellence', 'Burhanpur, Madhya Pradesh', 'Data-Driven Decisions', 'Science · Sport · Spirit'].concat(['CBSE Residential School', '25 Years of Excellence', 'Burhanpur, Madhya Pradesh', 'Data-Driven Decisions', 'Science · Sport · Spirit']).map((item, i) => (
              <span key={i} aria-hidden={i >= 5}><i>✦</i>{item}</span>
            ))}
          </div>
        </div>

        <section className="rm-section reveal" id="about">
          <div className="rm-about">
            <div className="rm-collage">
              <img className="rm-img-main" src="/images/assembly.webp" alt="Macro Vision Academy students in assembly" loading="lazy" decoding="async" width={1000} height={563} />
              <img className="rm-img-sub" src="/images/kids-running.webp" alt="Young students running and playing at Macro Vision Academy" loading="lazy" decoding="async" width={600} height={400} />
            </div>
            <div>
              <div className="rm-kicker">About the platform</div>
              <h2 className="rm-title">Built for clarity, designed for decisions</h2>
              <p className="rm-intro">
                The Macro Vision Academy Student Entrance Analytics System converts registration
                data into meaningful insight. It answers where students come from, how reach has
                changed over time and how registrations may evolve — using transparent,
                reproducible statistical methods.
              </p>
              <ul className="rm-checks">
                {CHECKS.map(item => <li key={item}>{item}</li>)}
              </ul>
              <a className="btn btn-primary" href="https://www.mvaburhanpur.com" target="_blank" rel="noreferrer">Visit the Official Academy Website →</a>
            </div>
          </div>
        </section>

        <section className="rm-section reveal" id="campus" style={{ paddingTop: 8 }}>
          <div className="rm-kicker">Campus Life</div>
          <h2 className="rm-title">Life at Macro Vision Academy</h2>
          <p className="rm-intro">Real moments from campus — laboratories, robotics, smart classrooms, debate and sport. Photographs from the academy community.</p>
          <div className="rm-gallery">
            {GALLERY.map((g, i) => (
              <figure className="rm-card" key={g.title} role="button" tabIndex={0} data-tab={`LOG 0${i + 1} G`} aria-label={`View photo: ${g.title}`}
                onClick={() => setLightbox(i)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setLightbox(i) } }}>
                <img src={g.src} alt={g.title} loading="lazy" decoding="async" width={900} height={675} />
                <figcaption><b>{g.title}</b><small>{g.sub}</small></figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="rm-dark" id="universe">
          <div className="rm-section reveal">
            <div className="rm-kicker">Live Data Universe</div>
            <h2 className="rm-title">Every state, a planet. Every city, a moon.</h2>
            <p className="rm-intro">The live interactive map of our student community — drag to spin, hover a planet, scroll to zoom.</p>
            <div className="rm-orbit-wrap">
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
          </div>
        </section>

        <section className="rm-section reveal" id="reach">
          <div className="rm-kicker">Student Reach</div>
          <h2 className="rm-title">Where our students come from</h2>
          <p className="rm-intro">Regional and international presence, shown as aggregated counts. Every figure below is generated from the active dataset.</p>
          <div className="rm-panels">
            <div className="rm-panel">
              <h3>Top states by registrations</h3>
              <p className="card-sub">Share of total selected records</p>
              {orbit && <MiniBars data={orbit.top_states} max={8} />}
            </div>
            <div className="rm-panel">
              <h3>Country-wise presence</h3>
              <p className="card-sub">Distribution across represented countries</p>
              {orbit && <MiniBars data={orbit.top_countries} max={8} color="#60A5FA" />}
            </div>
          </div>
        </section>

        <section className="rm-section reveal" id="growth" style={{ paddingTop: 8 }}>
          <div className="rm-kicker">Five-Year Growth</div>
          <h2 className="rm-title">Registration trend over time</h2>
          <p className="rm-intro">Year-over-year comparison computed as ((current − previous) / previous) × 100.</p>
          <div className="rm-panel" style={{ marginTop: 30 }}>
            {orbit ? <MiniTrend data={orbit.yearly} /> : <div className="mini-empty">Loading live data…</div>}
            <div className="table-wrap" style={{ marginTop: 16 }}>
              <table className="data">
                <thead><tr><th>Year</th><th style={{ textAlign: 'right' }}>Students</th><th style={{ textAlign: 'right' }}>Change</th><th style={{ textAlign: 'right' }}>Growth %</th></tr></thead>
                <tbody>{orbit?.yearly.map(y => (
                  <tr key={y.year}><td style={{ fontWeight: 700 }}>{y.year}</td><td className="num">{y.students.toLocaleString('en-IN')}</td>
                    <td className="num">{y.change >= 0 ? '+' : ''}{y.change.toLocaleString('en-IN')}</td>
                    <td className="num"><span className={`pill ${y.growth >= 0 ? 'green' : 'red'}`}>{y.growth >= 0 ? '+' : ''}{y.growth}%</span></td></tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="rm-section reveal" id="outlook" style={{ paddingTop: 8 }}>
          <div className="rm-kicker">Future Outlook</div>
          <h2 className="rm-title">Looking ahead — with honest uncertainty</h2>
          <p className="rm-intro">
            Forecasts use a back-tested linear or exponential trend chosen automatically by predictive accuracy.
            All future values are estimates, never guarantees.
          </p>
          <div className="rm-outlook">
            {[
              { y: orbit?.forecast.next_year, v: orbit?.forecast.next_year_predicted, label: 'Next year' },
              { y: (orbit?.forecast.next_year ?? 2026) + 2, v: orbit?.forecast.forecast_3y, label: 'In 3 years' },
              { y: (orbit?.forecast.next_year ?? 2026) + 4, v: orbit?.forecast.forecast_5y, label: 'In 5 years' },
              { y: (orbit?.forecast.next_year ?? 2026) + 9, v: orbit?.forecast.forecast_10y, label: 'In 10 years' },
            ].map(item => (
              <div className="rm-outlook-card" key={item.label}>
                <div className="rm-o-label">{item.label} · {item.y}</div>
                <div className="rm-o-value">{item.v != null ? <AnimatedNumber value={item.v} /> : '—'}</div>
                <div className="rm-o-sub">Estimate · {orbit?.forecast.method || '—'}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="rm-section" style={{ paddingTop: 8 }}>
          <div className="rm-cta reveal">
            <h2>Explore the full analytics platform</h2>
            <p>Complete dashboards, geographical analysis, forecasting, simulations, search and secure administration.</p>
            <button className="btn btn-gold" onClick={onLogin}>Open Analytics Dashboard →</button>
          </div>
        </section>
      </main>

      <footer className="rm-footer" id="contact">
        <div className="rm-footer-grid">
          <div>
            <img className="brand-logo" src="/images/logo-white.webp" alt="Macro Vision Academy" width={182} height={68} loading="lazy" />
            Burhanpur, Madhya Pradesh, India<br />
            Student Entrance Analytics &amp; Forecasting System<br />
            Public area shows aggregated statistics only.
          </div>
          <div>
            <h3>Explore</h3>
            <button type="button" onClick={() => scrollTo('about')} className="rm-foot-link">About the platform</button><br />
            <button type="button" onClick={() => scrollTo('campus')} className="rm-foot-link">Campus life</button><br />
            <button type="button" onClick={() => scrollTo('universe')} className="rm-foot-link">Data universe</button><br />
            <button type="button" onClick={() => scrollTo('outlook')} className="rm-foot-link">Future outlook</button>
          </div>
          <div>
            <h3>Access</h3>
            <button className="btn btn-sm btn-gold" onClick={onLogin}>Administrator Login</button>
            <div style={{ marginTop: 12, fontSize: 12 }}>Authorised school staff only</div>
            <div style={{ marginTop: 6, fontSize: 12 }}>
              Official website:{' '}
              <a href="https://www.mvaburhanpur.com" target="_blank" rel="noreferrer">mvaburhanpur.com</a>
            </div>
          </div>
        </div>
        <span className="barcode on-dark" aria-hidden="true" style={{ display: 'block', marginBottom: 14 }} />
        <div className="rm-logline">LOG 2026 · MVA.SYS synced · 16,500 records</div>
        <div className="rm-copy">© {new Date().getFullYear()} Macro Vision Academy · Analytics Platform v2.0</div>
      </footer>

      {lightbox !== null && (
        <div className="rm-lightbox" role="dialog" aria-modal="true" aria-label={`Photo: ${GALLERY[lightbox].title}`} onClick={() => setLightbox(null)}>
          <button type="button" className="rm-lb-close" autoFocus onClick={() => setLightbox(null)} aria-label="Close photo">×</button>
          <button type="button" className="rm-lb-nav prev" aria-label="Previous photo"
            onClick={e => { e.stopPropagation(); setLightbox((lightbox - 1 + GALLERY.length) % GALLERY.length) }}>‹</button>
          <figure onClick={e => e.stopPropagation()}>
            <img src={GALLERY[lightbox].src} alt={GALLERY[lightbox].title} />
            <figcaption><b>{GALLERY[lightbox].title}</b><small>{GALLERY[lightbox].sub}</small></figcaption>
          </figure>
          <button type="button" className="rm-lb-nav next" aria-label="Next photo"
            onClick={e => { e.stopPropagation(); setLightbox((lightbox + 1) % GALLERY.length) }}>›</button>
        </div>
      )}
    </div>
  )
}
