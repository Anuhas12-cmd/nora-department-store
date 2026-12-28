import { PMREMGenerator, Scene, WebGLRenderer } from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

/** Build a compact reflection map once for each independently mounted scene. */
export function createStudio(canvas: HTMLCanvasElement | OffscreenCanvas, pixelRatio: number) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setPixelRatio(pixelRatio)
  const room = new RoomEnvironment()
  const generator = new PMREMGenerator(renderer)
  const environment = generator.fromScene(room, 0.025, 0.1, 100, { size: 128 })
  room.dispose()
  generator.dispose()
  const scene = new Scene()
  scene.environment = environment.texture
  return {
    renderer,
    scene,
    disposeStudio() {
      environment.dispose()
      renderer.dispose()
    },
  }
}
