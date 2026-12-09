import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import LawyerCard from './LawyerCard.jsx'

const SWIPE_THRESHOLD = 100
const MAX_VISIBLE = 3

const CardStack = forwardRef(function CardStack({ deck, onSwipe }, ref) {
  const [drag, setDrag] = useState({ dx: 0, dy: 0, dragging: false })
  const [exit, setExit] = useState(null) // { direction: 'left' | 'right' | 'up' }
  const cardRef = useRef(null)
  const startRef = useRef({ x: 0, y: 0 })
  // Bloqueo síncrono mientras dura la animación de salida: evita que un
  // doble clic rápido dispare dos swipes (y cuente dos matches).
  const exitLockRef = useRef(false)

  const activeId = deck[0]?.id

  function handlePointerDown(e) {
    if (exit || exitLockRef.current) return
    startRef.current = { x: e.clientX, y: e.clientY }
    setDrag({ dx: 0, dy: 0, dragging: true })
    cardRef.current?.setPointerCapture?.(e.pointerId)
  }

  function handlePointerMove(e) {
    if (!drag.dragging || exit) return
    const dx = e.clientX - startRef.current.x
    const dy = e.clientY - startRef.current.y
    setDrag({ dx, dy, dragging: true })
  }

  function handlePointerUp(e) {
    if (!drag.dragging) return
    cardRef.current?.releasePointerCapture?.(e.pointerId)

    if (drag.dy < -SWIPE_THRESHOLD && Math.abs(drag.dy) > Math.abs(drag.dx)) {
      triggerExit('up')
    } else if (drag.dx > SWIPE_THRESHOLD) {
      triggerExit('right')
    } else if (drag.dx < -SWIPE_THRESHOLD) {
      triggerExit('left')
    } else {
      setDrag({ dx: 0, dy: 0, dragging: false })
    }
  }

  function triggerExit(direction) {
    if (exitLockRef.current || activeId === undefined) return
    exitLockRef.current = true
    setDrag((d) => ({ ...d, dragging: false }))
    setExit({ direction })
    const swipedId = activeId
    window.setTimeout(() => {
      setExit(null)
      setDrag({ dx: 0, dy: 0, dragging: false })
      exitLockRef.current = false
      onSwipe?.(swipedId, direction)
    }, 320)
  }

  useImperativeHandle(ref, () => ({
    swipeLeft: () => triggerExit('left'),
    swipeRight: () => triggerExit('right'),
    swipeUp: () => triggerExit('up'),
  }))

  function getTransform(position) {
    if (position === 0) {
      if (exit?.direction === 'right') {
        return `translate(150%, ${drag.dy}px) rotate(24deg)`
      }
      if (exit?.direction === 'left') {
        return `translate(-150%, ${drag.dy}px) rotate(-24deg)`
      }
      if (exit?.direction === 'up') {
        return `translate(0, -160%) scale(0.8) rotate(0deg)`
      }
      const rotate = drag.dx * 0.05
      return `translate(${drag.dx}px, ${drag.dy}px) rotate(${rotate}deg)`
    }
    const scale = 1 - position * 0.05
    return `translate(0, 0) scale(${scale})`
  }

  function getOpacity(position) {
    if (position === 0 && exit) return 0
    if (position === 0) return 1
    return position === 1 ? 0.5 : 0.25
  }

  return (
    <div className="card-stack">
      {deck.slice(0, MAX_VISIBLE).map((lawyer, position) => {
        const isActive = position === 0
        const dx = isActive ? drag.dx : 0
        const overlays = {
          match: isActive && !exit ? Math.min(Math.max(dx - 50, 0) / 60, 1) : exit?.direction === 'right' ? 1 : 0,
          pass: isActive && !exit ? Math.min(Math.max(-dx - 50, 0) / 60, 1) : exit?.direction === 'left' ? 1 : 0,
          superLike: exit?.direction === 'up' && isActive ? 1 : 0,
        }

        return (
          <LawyerCard
            key={lawyer.id}
            ref={isActive ? cardRef : null}
            lawyer={lawyer}
            isActive={isActive}
            overlays={overlays}
            style={{
              zIndex: MAX_VISIBLE - position,
              opacity: getOpacity(position),
              transform: getTransform(position),
              transition: isActive && drag.dragging ? 'none' : 'transform 0.32s cubic-bezier(.2,.7,.3,1), opacity 0.32s ease',
              touchAction: 'none',
            }}
            handlers={{
              onPointerDown: handlePointerDown,
              onPointerMove: handlePointerMove,
              onPointerUp: handlePointerUp,
              onPointerCancel: handlePointerUp,
            }}
          />
        )
      }).reverse()}
    </div>
  )
})

export default CardStack
