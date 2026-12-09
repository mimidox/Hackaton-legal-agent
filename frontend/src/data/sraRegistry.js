// REGISTRO SIMULADO del Registro Público de la Abogacía (RPA).
// En producción esta consulta se haría contra el sistema oficial del RPA
// (Ley N° 387 del Ejercicio de la Abogacía y su reglamento, D.S. N° 1760),
// administrado hoy por la Gestora SAJ-RPA (D.S. N° 4896). Aquí todos los datos son ficticios.

const registry = [
  { matricula: 'RPA-LP-10234', ci: '4567123', nombre: 'maría quispe', estado: 'habilitado', departamento: 'La Paz', desde: '2016' },
  { matricula: 'RPA-LP-08711', ci: '3987456', nombre: 'javier condori', estado: 'habilitado', departamento: 'La Paz', desde: '2012' },
  { matricula: 'RPA-CB-11502', ci: '6123987', nombre: 'valeria fernández', estado: 'habilitado', departamento: 'Cochabamba', desde: '2018' },
  { matricula: 'RPA-SC-09876', ci: '5234876', nombre: 'ramiro flores', estado: 'habilitado', departamento: 'Santa Cruz', desde: '2014' },
  { matricula: 'RPA-LP-12045', ci: '7012345', nombre: 'cecilia mamani', estado: 'habilitado', departamento: 'La Paz', desde: '2019' },
  // Para probar el registro de un abogado nuevo en la demo:
  { matricula: 'RPA-LP-13377', ci: '8123456', nombre: 'lucía choque', estado: 'habilitado', departamento: 'El Alto', desde: '2021' },
  { matricula: 'RPA-CB-13410', ci: '8234567', nombre: 'pablo vargas', estado: 'habilitado', departamento: 'Cochabamba', desde: '2022' },
  // Caso negativo para mostrar que la verificación rechaza matrículas no habilitadas:
  { matricula: 'RPA-LP-07001', ci: '3011223', nombre: 'carlos rojas', estado: 'suspendido', departamento: 'La Paz', desde: '2010' },
]

function normalize(value) {
  return String(value || '').trim().toUpperCase().replace(/\s+/g, '')
}

/**
 * Simula la consulta al RPA. Devuelve una promesa para imitar una llamada de red.
 * El motivo es un código (not_found, ci_mismatch, suspended): la interfaz lo traduce con t(`registry.${motivo}`).
 * @returns {Promise<{ok: boolean, motivo?: string, registro?: object}>}
 */
export function verifyInRegistry({ matricula, ci }) {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      const record = registry.find((r) => normalize(r.matricula) === normalize(matricula))
      if (!record) {
        resolve({ ok: false, motivo: 'not_found' })
        return
      }
      if (ci !== undefined && normalize(record.ci) !== normalize(ci)) {
        resolve({ ok: false, motivo: 'ci_mismatch' })
        return
      }
      if (record.estado !== 'habilitado') {
        resolve({ ok: false, motivo: 'suspended', registro: record })
        return
      }
      resolve({ ok: true, registro: record })
    }, 900)
  })
}

/**
 * Lectura inmediata de la ficha pública (departamento, año de registro) para
 * mostrarla al abrir un perfil. La verificación en vivo sigue siendo verifyInRegistry.
 * @returns {{departamento: string, desde: string, estado: string} | null}
 */
export function getRegistryRecord(matricula) {
  const record = registry.find((r) => normalize(r.matricula) === normalize(matricula))
  if (!record) return null
  return { departamento: record.departamento, desde: record.desde, estado: record.estado }
}

// La pista con datos de prueba para la demo está en src/locales (clave panel.hint).
