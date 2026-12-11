import { useEffect, useRef } from 'react'

const COPPER = ['96,165,250', '37,99,235', '245,197,66', '59,130,246', '147,197,253']

type Particle = { x: number; y: number; vx: number; vy: number; r: number; c: string; phase: number }

/** Animated copper particle field — pure JavaScript canvas, pauses off-screen/hidden. */
export default function CopperCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !canvas.parentElement) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, raf = 0, running = false, visible = true
    let particles: Particle[] = []
    const mouse = { x: -9999, y: -9999 }
    let meteor: { x: number; y: number; vx: number; vy: number; life: number } | null = null

    const seed = () => {
      const count = Math.min(90, Math.max(28, Math.floor((w * h) / 22000)))
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -(0.12 + Math.random() * 0.35),
        r: 1 + Math.random() * 1.8,
        c: COPPER[Math.floor(Math.random() * COPPER.length)],
        phase: Math.random() * Math.PI * 2,
      }))
    }

    const resize = () => {
      const parent = canvas.parentElement!
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = parent.clientWidth; h = parent.clientHeight
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seed()
      if (reduced) draw(0)
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      // links
      ctx.lineWidth = 1
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i]
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j]
          const dx = a.x - b.x, dy = a.y - b.y
          const d2 = dx * dx + dy * dy
          if (d2 < 120 * 120) {
            ctx.strokeStyle = `rgba(${a.c},${0.14 * (1 - Math.sqrt(d2) / 120)})`
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
          }
        }
      }
      // particles (twinkle + gentle mouse glow)
      for (const p of particles) {
        const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t / 900 + p.phase))
        const md = Math.hypot(p.x - mouse.x, p.y - mouse.y)
        const glow = md < 150 ? 1.6 : 1
        ctx.fillStyle = `rgba(${p.c},${Math.min(1, 0.95 * tw * glow)})`
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * glow, 0, Math.PI * 2); ctx.fill()
      }
    }

    const step = (now: number) => {
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy
        if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w }
        if (p.x < -6) p.x = w + 6
        if (p.x > w + 6) p.x = -6
      }
      draw(now)
      // Occasional shooting star streaking across the hero sky.
      if (!meteor && Math.random() < 0.0035) {
        meteor = { x: Math.random() * w * 0.5 + w * 0.3, y: Math.random() * h * 0.25, vx: -(5 + Math.random() * 4), vy: 2.6 + Math.random() * 1.6, life: 46 }
      }
      if (meteor) {
        meteor.x += meteor.vx; meteor.y += meteor.vy; meteor.life--
        const a = Math.max(0, meteor.life / 46)
        ctx.strokeStyle = `rgba(247,222,139,${0.75 * a})`
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(meteor.x, meteor.y)
        ctx.lineTo(meteor.x - meteor.vx * 9, meteor.y - meteor.vy * 9)
        ctx.stroke()
        ctx.fillStyle = `rgba(255,255,255,${a})`
        ctx.beginPath(); ctx.arc(meteor.x, meteor.y, 2.2, 0, Math.PI * 2); ctx.fill()
        if (meteor.life <= 0 || meteor.x < -80 || meteor.y > h + 40) meteor = null
      }
      if (visible && !document.hidden && !reduced) raf = requestAnimationFrame(step)
      else running = false
    }
    const start = () => {
      if (running || reduced) return
      running = true
      raf = requestAnimationFrame(step)
    }

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      mouse.x = e.clientX - rect.left; mouse.y = e.clientY - rect.top
    }
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999 }
    const onVis = () => { if (!document.hidden) start() }

    const io = new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? true
      if (visible) start()
    }, { threshold: 0 })
    io.observe(canvas.parentElement)
    const ro = new ResizeObserver(resize)
    ro.observe(canvas.parentElement)
    window.addEventListener('pointermove', onMove)
    canvas.parentElement.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', onVis)

    resize()
    // Start on idle so first paint (text/stats) is never blocked by the canvas.
    const win = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }
    let idleId = 0
    let idleIsTimer = false
    if (win.requestIdleCallback) idleId = win.requestIdleCallback(() => start(), { timeout: 900 })
    else { idleIsTimer = true; idleId = window.setTimeout(() => start(), 250) }

    return () => {
      cancelAnimationFrame(raf)
      if (idleIsTimer) window.clearTimeout(idleId)
      else win.cancelIdleCallback?.(idleId)
      io.disconnect(); ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      canvas.parentElement?.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return <canvas ref={ref} className="copper-canvas" aria-hidden="true" />
}
