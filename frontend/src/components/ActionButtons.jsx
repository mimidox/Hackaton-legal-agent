export default function ActionButtons({ onPass, onSuperLike, onLike, disabled }) {
  return (
    <div className="action-buttons">
      <button
        className="action-btn action-nope"
        onClick={onPass}
        disabled={disabled}
        aria-label="pasar"
      >
        ✗
      </button>
      <button
        className="action-btn action-super"
        onClick={onSuperLike}
        disabled={disabled}
        aria-label="super like"
      >
        ⭐
      </button>
      <button
        className="action-btn action-like"
        onClick={onLike}
        disabled={disabled}
        aria-label="me interesa"
      >
        ♥
      </button>
    </div>
  )
}
