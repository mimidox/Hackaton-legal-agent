import { useEffect, useState } from 'react'
import { useI18n } from '../i18n.jsx'
import { formatBs } from '../utils/format.js'
import { totals, linkedRecords, ensureCase, advanceCase, seedDemo, resetDemo, stages } from '../data/demoStore.js'
import './DemoWorkspace.css'

const copy = {
  es: ['Modo demo','Cargar ejemplo','Reiniciar demo','Expedientes compartidos','Ingresos profesionales','Comisión','Pagos','Devoluciones','Crear expediente','Sin expedientes vinculados','Documentos compartidos','Mensajes','¿Borrar los datos locales de Ama Llulla y cargar el ejemplo?','Datos ficticios; no introduzcas información real.','Clientes','Estado'],
  en: ['Demo mode','Load sample','Reset demo','Shared cases','Professional earnings','Commission','Payments','Refunds','Create case','No linked cases','Shared documents','Messages','Delete local Ama Llulla data and load the sample?','Fictional data; do not enter real information.','Clients','Status'],
  qu: ['Qhawachina','Qhawachinata churay','Qhawachinata musuqmanta qallariy','Expedientes compartidos','Ingresos profesionales','Comisión','Pagos','Devoluciones','Crear expediente','Sin expedientes vinculados','Documentos compartidos','Mensajes','¿Borrar los datos locales de Ama Llulla y cargar el ejemplo?','Datos ficticios; no introduzcas información real.','Clientes','Estado'],
  ay: ['Uñacht’ayaña','Uñacht’äwi','Mayampi qalltaña','Expedientes compartidos','Ingresos profesionales','Comisión','Pagos','Devoluciones','Crear expediente','Sin expedientes vinculados','Documentos compartidos','Mensajes','¿Borrar los datos locales de Ama Llulla y cargar el ejemplo?','Datos ficticios; no introduzcas información real.','Clientes','Estado'],
}
export default function DemoWorkspace({ user, appointments = [] }) {
  const { language, locale } = useI18n()
  const c = copy[language] ?? copy.es
  const [revision, setRevision] = useState(0)
  const [error, setError] = useState('')
  useEffect(() => {
    const refresh = () => setRevision(n => n + 1)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('focus', refresh) }
  }, [])
  if (!user) return null
  const rows = linkedRecords(appointments)
  const money = totals(appointments)
  function act(fn) { try { fn(); setRevision(n=>n+1); setError('') } catch(e) { setError(e.message) } }
  return <details className="demo-workspace" data-revision={revision}>
    <summary>{c[0]}</summary>
    <p className="demo-note">{c[13]}</p>
    {user.role === 'admin' && <div className="demo-actions"><button onClick={()=>act(()=>{seedDemo(); window.location.reload()})}>{c[1]}</button><button onClick={()=>{if(window.confirm(c[12])) act(()=>{resetDemo(); window.location.reload()})}}>{c[2]}</button></div>}
    <div className="demo-metrics">
      {[[c[6],money.gross],[c[4],money.net],[c[5],money.commission],[c[7],money.refunds]].filter((_,i)=>user.role!=='common'||i!==1).map(([label,value])=><div key={label}><small>{label}</small><strong>{formatBs(value,locale)}</strong></div>)}
      <div><small>{c[14]}</small><strong>{new Set(rows.map(r=>r.client.id)).size}</strong></div>
    </div>
    <h3>{c[3]}</h3>
    {!rows.length && <p>{c[9]}</p>}
    {rows.map(({appointment:a,client,cases,documents,messages})=><article key={a.id}>
      <strong>{user.role==='common'?a.lawyerName:client.name}</strong><p>{a.appointmentDate} · {a.appointmentTime} · {a.status}</p>
      {user.role==='common' && !cases.length && a.status!=='cancelada' && <button onClick={()=>act(()=>ensureCase(user,a))}>{c[8]}</button>}
      {cases.map(item=><div key={item.id}><p>{item.title} · {item.caseNumber}</p>{user.role==='professional' && a.status!=='cancelada'?<label>{c[15]} <select value={item.stage} onChange={e=>act(()=>advanceCase(user,a.id,item.id,e.target.value))}>{stages.map(stage=><option key={stage}>{stage}</option>)}</select></label>:<p>{c[15]}: {item.stage}</p>}</div>)}
      {user.role!=='admin' && <><p>{c[10]}: {documents.length}</p>{documents.map(d=><p key={d.id}>{d.name}</p>)}<p>{c[11]}: {messages.length}</p>{messages.map(m=><p key={m.id}>{m.body}</p>)}</>}
    </article>)}
    {error && <p role="alert">{error}</p>}
  </details>
}
