import { useEffect, useId, useRef, useState } from 'react'
import { RuntimeLoader } from '@rive-app/canvas'
import wasmUrl from '@rive-app/canvas/rive.wasm?url'
import fallbackWasmUrl from '@rive-app/canvas/rive_fallback.wasm?url'
import sproutUrl from '../../assets/mascot/interactive-sprout.riv?url'
import './SproutMascot.css'

const size = 160
const crop = { minX: 78, minY: 131, maxX: 434, maxY: 487 }
const frame = { minX: 0, minY: 0, maxX: size, maxY: size }
const gazeRestRadius = 42
let sproutFile

// The Marketplace export combines the mascot, scenery and game controls in one artboard.
// Its paint order places the character between its first outline and the backdrop overlays.
function makeMascotRenderer(runtime, canvas) {
  const context = canvas.getContext('2d')
  let layer = 'scenery'
  const characterOnly = new Proxy(context, {
    get(target, key) {
      if (key === 'fill' || key === 'stroke') {
        return (...args) => {
          const paint = key === 'stroke' ? target.strokeStyle : target.fillStyle
          if (layer === 'scenery' && key === 'stroke' && paint === '#405112') layer = 'character'
          if (layer === 'character' && typeof paint === 'string' && (
            paint === '#b9ab9a' || paint === '#3a4173' || /^rgba?\(0,\s*0,\s*0,/.test(paint) ||
            /^rgba?\(255,\s*250,\s*124,/.test(paint)
          )) layer = 'after-character'
          if (layer === 'character') target[key](...args)
        }
      }
      const value = Reflect.get(target, key, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
    set(target, key, value) {
      return Reflect.set(target, key, value, target)
    },
  })
  return {
    renderer: runtime.makeRenderer({ width: canvas.width, height: canvas.height, getContext: () => characterOnly }),
    resetLayer: () => { layer = 'scenery' },
  }
}

function loadSprout() {
  if (!sproutFile) {
    RuntimeLoader.setWasmUrl(wasmUrl)
    RuntimeLoader.setWasmFallbackUrl(fallbackWasmUrl)
    sproutFile = Promise.all([RuntimeLoader.awaitInstance(), fetch(sproutUrl)]).then(async ([runtime, response]) => {
      if (!response.ok) throw new Error('Could not load the sprout')
      // The original mini-game audio is omitted. Chunked keeps its own sound cues.
      const file = await runtime.load(new Uint8Array(await response.arrayBuffer()), { loadContents: () => true }, false)
      return { runtime, file }
    }).catch((error) => {
      sproutFile = undefined
      throw error
    })
  }
  return sproutFile
}

export default function SproutMascot({ mood = 'idle', gaze = 0, reactionId, className = '' }) {
  const canvasRef = useRef(null)
  const tintId = useId()
  const player = useRef(null)
  const requested = useRef({ mood, gaze, reactionId })

  useEffect(() => {
    requested.current = { mood, gaze, reactionId }
    player.current?.(requested.current)
  }, [mood, gaze, reactionId])

  useEffect(() => {
    const canvas = canvasRef.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let disposed = false
    let disposePlayer
    loadSprout().then(({ runtime, file }) => {
      if (disposed) return
      const board = file.artboardByName('mascot')
      const machine = new runtime.StateMachineInstance(board.stateMachineByName('State Machine 1'), board)
      const { renderer, resetLayer } = makeMascotRenderer(runtime, canvas)
      const input = new Map()
      for (let i = 0; i < machine.inputCount(); i++) {
        const parameter = machine.input(i)
        if (parameter.type === runtime.SMIInput.bool) input.set(parameter.name, parameter.asBool())
      }
      let requestId
      let lastFrame
      let remaining = 0
      let pointer
      let gazeChanged = true
      let gazeTarget

      function setInput(name, value) {
        input.get(name).value = value
      }

      function draw() {
        resetLayer()
        renderer.beginFrame()
        renderer.save()
        renderer.align(runtime.Fit.cover, runtime.Alignment.center, frame, crop)
        board.draw(renderer)
        renderer.restore()
      }

      function advance(seconds) {
        if (gazeTarget) machine.pointerMove(gazeTarget.x, gazeTarget.y, 1)
        machine.advanceAndApply(seconds)
        board.advance(seconds)
      }

      function applyGaze() {
        const { mood: currentMood, gaze: direction } = requested.current
        const tracking = currentMood !== 'sleep' && remaining <= 0
        if (tracking && pointer && !motion.matches) {
          const bounds = canvas.getBoundingClientRect()
          const dx = pointer.x - (bounds.left + bounds.width / 2)
          const dy = pointer.y - (bounds.top + bounds.height / 2)
          const distance = Math.hypot(dx, dy)
          if (distance > gazeRestRadius) {
            // Aim beyond the face so both pupils look in the same direction.
            gazeTarget = { x: 256 + (dx / distance) * 192, y: 309 + (dy / distance) * 226 }
          }
        } else {
          gazeTarget = tracking && direction !== 0
            ? { x: direction < 0 ? 64 : 448, y: 340 }
            : undefined
        }
        setInput('follow', Boolean(gazeTarget))
        gazeChanged = false
      }

      function trackPointer(event) {
        if (event.pointerType !== 'mouse' || motion.matches) return
        pointer = { x: event.clientX, y: event.clientY }
        gazeChanged = true
      }

      function clearPointer() {
        pointer = undefined
        gazeChanged = true
      }

      function invalidateGaze() {
        if (pointer) gazeChanged = true
      }

      function tick(time) {
        const step = lastFrame === undefined ? 0 : Math.min((time - lastFrame) / 1000, 0.05)
        lastFrame = time
        if (remaining > 0) {
          remaining -= step
          if (remaining <= 0) {
            setInput('isSleeping', false)
            setInput('isTickling', false)
            setInput('isLeafDragging', false)
            gazeChanged = true
          }
        }
        if (gazeChanged) applyGaze()
        advance(step)
        draw()
        requestId = runtime.requestAnimationFrame(tick)
      }

      function update({ mood: nextMood }) {
        const reduced = motion.matches
        const waking = nextMood === 'wake' && !reduced
        const happy = nextMood === 'happy' || nextMood === 'party'
        remaining = waking ? 0.7 : happy && !reduced ? (nextMood === 'party' ? 1.55 : 0.7) : 0
        setInput('isSleeping', nextMood === 'sleep' || waking)
        setInput('isTickling', happy)
        setInput('isLeafDragging', happy)
        applyGaze()
        if (reduced) {
          for (let i = 0; i < 50; i++) advance(1 / 60)
          draw()
          runtime.resolveAnimationFrame()
        }
      }

      function applyMotionPreference() {
        if (requestId !== undefined) runtime.cancelAnimationFrame(requestId)
        requestId = undefined
        lastFrame = undefined
        update(requested.current)
        if (!motion.matches) requestId = runtime.requestAnimationFrame(tick)
      }

      player.current = update
      applyMotionPreference()
      motion.addEventListener('change', applyMotionPreference)
      window.addEventListener('pointermove', trackPointer, { passive: true })
      window.addEventListener('scroll', invalidateGaze, { capture: true, passive: true })
      window.addEventListener('resize', invalidateGaze)
      window.addEventListener('blur', clearPointer)
      document.documentElement.addEventListener('pointerleave', clearPointer)
      disposePlayer = () => {
        motion.removeEventListener('change', applyMotionPreference)
        window.removeEventListener('pointermove', trackPointer)
        window.removeEventListener('scroll', invalidateGaze, true)
        window.removeEventListener('resize', invalidateGaze)
        window.removeEventListener('blur', clearPointer)
        document.documentElement.removeEventListener('pointerleave', clearPointer)
        if (requestId !== undefined) runtime.cancelAnimationFrame(requestId)
        machine.delete()
        board.delete()
        renderer.delete()
      }
    }).catch(() => {
      if (!disposed) canvas.hidden = true
    })
    return () => {
      disposed = true
      player.current = null
      disposePlayer?.()
    }
  }, [])

  return <span aria-hidden="true" className={`sprout-mascot ${className}`}>
    <svg width="0" height="0" className="sprout-mascot__filter" focusable="false">
      <filter id={tintId} colorInterpolationFilters="sRGB">
        <feFlood className="sprout-mascot__tint" result="palette" />
        <feBlend in="palette" in2="SourceGraphic" mode="color" result="colored" />
        <feComposite in="colored" in2="SourceAlpha" operator="in" />
      </filter>
    </svg>
    <canvas ref={canvasRef} width={size} height={size} style={{ filter: `url(#${tintId})` }} />
  </span>
}

export function DaySprout({ userId, date, reaction }) {
  const storageKey = `chunked:sprout-awake:${userId}`
  const [firstOpen] = useState(() => {
    try {
      return localStorage.getItem(storageKey) !== date
    } catch {
      return true
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, date)
    } catch {
      // Waking still works for this visit when storage is unavailable.
    }
  }, [storageKey, date])

  return <SproutMascot reactionId={reaction?.id} mood={reaction?.mood ?? (firstOpen ? 'wake' : 'idle')} />
}
