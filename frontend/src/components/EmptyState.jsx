export default function EmptyState({ onReset }) {
  return (
    <div className="empty-state">
      <div className="empty-emoji">🎉</div>
      <p className="empty-title">¡no hay más abogados!</p>
      <p className="empty-subtitle">revisa tus matches o habla con lulu</p>
      <button className="empty-reset" onClick={onReset}>
        volver a explorar
      </button>
    </div>
  )
}
