import { BoxGeometry, Mesh, MeshStandardMaterial, PerspectiveCamera, MathUtils } from 'three'
import { createStudio } from './studio'

// Sweep a rounded rectangular cross-section around an open arc. The changing
// radius and rim height give the polished face its two asymmetric folds.
function bracelet(compact: boolean) {
  const geometry = new BoxGeometry(2, 2, 2, compact ? 144 : 192, compact ? 36 : 48, 10)
  // Reflections use vertex normals and the studio environment only.
  geometry.deleteAttribute('uv')
  const v = geometry.attributes.position
  for (let i = 0; i < v.count; i++) {
    const u = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const a = u * 2.73
    const t = MathUtils.clamp(y, -0.94, 0.94)
    const k = MathUtils.clamp(z, -0.55, 0.55)
    const edge = MathUtils.clamp(u, -0.992, 0.992)
    const dx = (u - edge) * 2.73,
      dy = (y - t) * 0.42,
      dz = (z - k) * 0.054
    const bevel = 0.022 / (Math.hypot(dx, dy, dz) || 1)
    const angle = edge * 2.73 + dx * bevel
    const face = (1 + z) * 0.5
    const ripple = Math.cos(6 * a - 1.95 * y + 0.45 * Math.sin(3 * a))
    const radius =
      1 +
      k * 0.054 +
      dz * bevel +
      face * (1 - y * y) * (0.09 + 0.068 * ripple) +
      0.018 * Math.sin(4 * a + 2 * y)
    const height =
      (0.42 * t + dy * bevel) * (1 - 0.22 * u * u + 0.06 * Math.sin(4 * a)) +
      0.035 * Math.sin(5 * a + 1.6 * y)
    v.setXYZ(i, radius * Math.sin(angle), height, radius * Math.cos(angle))
  }
  geometry.computeVertexNormals()
  return geometry
}

export function mountCuff(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
) {
  const compact = innerWidth <= 760
  const studio = createStudio(canvas, context, Math.min(devicePixelRatio, compact ? 1.25 : 1.5))
  const { renderer, scene, disposeStudio } = studio

  const cuff = new Mesh(
    bracelet(compact),
    new MeshStandardMaterial({
      color: 0xffc777,
      metalness: 1,
      roughness: 0.19,
      envMapIntensity: 1.45,
    }),
  )
  scene.add(cuff)
  const camera = new PerspectiveCamera(36, 1, 0.1, 40)
  const stage = host.querySelector<HTMLElement>('.cuff-frame')!
  const art = host.querySelector<HTMLElement>('.cuff-art')!
  const intro = host.querySelector<HTMLElement>('.cuff-intro')!
  const offer = host.querySelector<HTMLElement>('.cuff-offer')!
  art.append(canvas)
  let raf = 0
  const draw = () => {
    raf = 0
    const rect = host.getBoundingClientRect()
    const p = MathUtils.clamp(-rect.top / Math.max(1, rect.height - stage.clientHeight), 0, 1)
    const turn = MathUtils.smootherstep(p, 0.19, 0.79)
    const narrow = stage.clientWidth <= 760
    art.style.left = (narrow ? 50 : 73 - 46 * turn) + '%'
    intro.style.opacity = String(1 - MathUtils.smoothstep(p, 0.22, 0.39))
    offer.style.opacity = String(MathUtils.smoothstep(p, 0.6, 0.76))
    offer.inert = p < 0.6
    stage.style.setProperty('--progress', String(p))
    camera.position.z = 4.25 + turn * 0.3 - Math.sin(Math.PI * turn) * 0.67
    cuff.rotation.set(
      0.43 + Math.sin(p * Math.PI) * 0.75,
      0.72 - turn * 2.05 - p * 0.33,
      -0.39 + 0.65 * turn + 0.23 * p,
      'ZXY',
    )
    renderer.render(scene, camera)
  }
  const request = () => {
    if (!raf) raf = requestAnimationFrame(draw)
  }
  const resize = () => {
    const w = art.clientWidth,
      h = art.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    request()
  }
  host.classList.add('rendered')
  const observer = new ResizeObserver(resize)
  observer.observe(art)
  resize()
  let visible = false
  const intersection = new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting
      if (visible) {
        window.addEventListener('scroll', request, { passive: true })
        request()
      } else window.removeEventListener('scroll', request)
    },
    { rootMargin: '150px' },
  )
  intersection.observe(host)
  const dispose = () => {
    intersection.disconnect()
    observer.disconnect()
    cancelAnimationFrame(raf)
    window.removeEventListener('scroll', request)
    canvas.removeEventListener('webglcontextlost', dispose)
    canvas.remove()
    host.classList.remove('rendered')
    host.classList.add('fallback')
    intro.style.opacity = offer.style.opacity = art.style.left = ''
    offer.inert = false
    cuff.geometry.dispose()
    cuff.material.dispose()
    disposeStudio()
  }
  canvas.addEventListener('webglcontextlost', dispose)
  return dispose
}
