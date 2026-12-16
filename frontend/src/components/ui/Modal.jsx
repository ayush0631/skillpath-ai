import { useLayoutEffect, useRef, useId } from 'react'
import { createPortal } from 'react-dom'
import { FiX } from 'react-icons/fi'

const Modal = ({ isOpen, onClose, title, children, maxWidth = 520 }) => {
  const dialog = useRef(null)
  const titleId = useId()

  useLayoutEffect(() => {
    if (!isOpen) return
    const element = dialog.current
    const trigger = document.activeElement
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    element.showModal()
    return () => {
      element.close()
      if (trigger?.isConnected) trigger.focus()
      document.body.style.overflow = previous
    }
  }, [isOpen])

  if (!isOpen) return null

  return createPortal(
    <dialog ref={dialog} aria-labelledby={titleId} className="modal-box" style={{ maxWidth }}
      onCancel={e => { e.preventDefault(); onClose() }}
      onClick={e => {
        if (e.target !== dialog.current) return
        const rect = dialog.current.getBoundingClientRect()
        if (e.clientX < rect.left || e.clientX > rect.right ||
            e.clientY < rect.top || e.clientY > rect.bottom) onClose()
      }}>
      <div className="modal-header">
        <h3 id={titleId} className="modal-title">{title}</h3>
        <button type="button" className="modal-close" aria-label="Close dialog" onClick={onClose}><FiX /></button>
      </div>
      {children}
    </dialog>,
    document.body
  )
}

export default Modal
