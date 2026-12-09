# ⚖️ Ama Llulla — MVP

**Ama Llulla** es una plataforma de justicia accesible para Bolivia. Conecta a las personas con
abogados verificados y con precio público, y ofrece a **Lulu**, una asistente legal que orienta con
normas bolivianas y **siempre cita el artículo** que respalda su respuesta.

Este repositorio contiene el MVP: una app móvil web (React 18 + Vite 5 + react-leaflet) que funciona
por completo en el navegador, sin backend.

---

## Funciones (Figura 1.1)

| # | Función | Estado | Cómo se cumple en el MVP |
|---|---------|--------|--------------------------|
| 1 | Acceso (web/PWA, idioma y sesión) | **simulado** | Al abrir por primera vez se elige idioma y luego se inicia sesión. Hay cuentas de prueba para administración, persona común y profesional; los perfiles y la sesión se guardan localmente. |
| 2 | Recepción de consultas por texto o voz | **real** | Campo de texto y dictado por voz con la Web Speech API (Chrome). Lulu también lee sus respuestas en voz alta. |
| 3 | Procesamiento con IA (Lulu + RAG) | **real** (búsqueda local) | `lulu/engine.js` busca en la base normativa y arma la respuesta. El modo con modelo de IA es opcional (`VITE_LULU_API_URL`) y no viene incluido. |
| 4 | Validación normativa (citas verificables) | **real** | Cada respuesta muestra sus citas (norma, artículo, resumen y enlace a lexivox). Si no hay una norma en la base, Lulu lo dice y no cita nada. |
| 5 | Verificación de abogados (SRA) | **simulado** | La matrícula y la CI se comparan con un registro ficticio que imita al Registro Público de la Abogacía. Todo sello dice "(demo)". |
| 6 | Gestión de perfiles y tarifas | **real** (en el dispositivo) | Panel "soy abogado/a": verificar, cargar perfil y tarifa, publicar y despublicar. Se guarda en `localStorage`. |
| 7 | Vinculación con abogados | **real** | Explorar (deslizar), filtros por especialidad, precio, idioma y primera consulta gratis, favoritos, y el salto desde Lulu ("ver abogados de laboral"). |
| 8 | Contratación y pagos (con comisión) | **simulado** | Agenda de cita y pago de prueba (QR falso o tarjeta de prueba). El desglose de la comisión del 7 % sí se calcula y se guarda en la cita. |
| 9 | Seguridad y mantenimiento | **real** | La persona común puede consultar, recuperar y borrar el historial local de Lulu. La pantalla de privacidad explica qué se guarda y permite borrarlo todo. Hay ayuda y preguntas frecuentes. El contacto de soporte es de demo. |
| 10 | Panel administrativo | **simulado** | Dashboard, gestión local de usuarios y roles, contenido, reportes CSV, seguridad, auditoría, notificaciones, monitoreo, configuración, respaldos y soporte. |
| 11 | Portal de persona común | **simulado** | Perfil, casos, documentos locales, citas y pagos de demo, directorio/comparador, favoritos, mensajes, recordatorios, biblioteca jurídica, reseñas, Lulu Pro, soporte y accesibilidad. |

---

## Cómo ejecutarlo

Requisitos: **Node.js 18 o superior** y npm.

```bash
cd frontend && npm install && npm run dev
```

Se abre en **http://localhost:5173**. Para verla como app móvil, activa el modo responsive de las
herramientas del navegador o entra desde el celular con la IP local que muestra Vite.

> El dictado por voz necesita Chrome (o Edge). En otros navegadores el micrófono aparece desactivado.

### Cuentas de prueba

Después de elegir el idioma, inicia sesión con una de estas cuentas (contraseña para todas: `Admin123`):

| Rol | Correo |
|-----|--------|
| Administración | `admin@ama-llulla.demo` |
| Persona común | `usuario@ama-llulla.demo` |
| Profesional | `abogado@ama-llulla.demo` |

También se pueden crear cuentas locales desde la pantalla de acceso. No hay servidor de autenticación:
las cuentas y sesión son solo para la demostración y quedan en el navegador. El profesional demo entra directamente a su agenda, con calendario mensual, horarios y checklist
persistente, más un dashboard de ingresos mensuales y devoluciones simuladas. No ve la búsqueda ni las
tarjetas de abogados, pero conserva acceso a Lulu (con preguntas sugeridas para profesionales) y al mapa.
El panel de administración tiene doce módulos: dashboard, usuarios, roles, contenido y negocio,
reportes, seguridad, auditoría, notificaciones, monitoreo, configuración, respaldos y soporte. Sus
datos también son locales y simulados; los roles personalizados no aplican permisos en el servidor.
MFA, sesiones multidispositivo, API, base de datos, IP, correo y monitoreo externo no son reales.
Los respaldos locales exportan citas, perfiles publicados y configuración administrativa; no contienen
contraseñas ni sesiones.
La persona común dispone de un portal personal para dar seguimiento a sus casos, gestionar citas,
consultar pagos y usar las funciones adicionales del MVP. Los documentos se quedan sin cifrar en el
navegador; la mensajería, el compartir archivos, los reembolsos, las reseñas, las notificaciones y Lulu
Pro son simulaciones locales. No uses documentos legales ni información personal real.

## Cómo compilarlo

```bash
cd frontend
npm run build      # genera frontend/dist
npm run preview    # sirve el build localmente
```

El service worker (modo sin conexión e instalación como app) **solo se registra en el build de
producción**, no con `npm run dev`. Para instalarla en Android: abre el sitio en Chrome y elige
"Agregar a la pantalla de inicio".

---

## Lulu: búsqueda local y modo IA opcional

Lulu funciona sin servidor. `frontend/src/lulu/engine.js` normaliza la pregunta (minúsculas, sin
tildes ni signos, sin palabras vacías), puntúa cada tema de `knowledgeBase.js` (3 puntos por palabra
clave, 1 por coincidencia en el título o la respuesta) y responde con el texto, los pasos y las citas
del mejor tema. Si ningún tema pasa el umbral mínimo, responde que no encontró una norma y
**no da ninguna cita**.

### Variable opcional `VITE_LULU_API_URL`

Para que un modelo de IA redacte la respuesta, crea `frontend/.env.local` con:

```
VITE_LULU_API_URL=https://tu-servicio/lulu
```

- La app hace `POST` a esa URL con `{ "pregunta": "...", "articulos": [{ "norma", "articulo", "resumen" }] }`
  y espera `{ "respuesta": "..." }`.
- **Las citas siempre salen del buscador local, nunca del modelo.**
- Solo se llama al modelo si el buscador encontró normas (no en temas de la plataforma ni cuando no hay coincidencias).
- Tiempo límite de 8 s: si el servicio falla o tarda, se usa la respuesta local sin mostrar error.
- Este repo no incluye ese backend.

---

## Estructura de carpetas

```
Hackaton-legal-agent/
├── README.md
└── frontend/
    ├── index.html              # enlaza el manifest y los íconos
    ├── package.json
    ├── vite.config.js
    ├── public/
    │   ├── manifest.webmanifest
    │   ├── sw.js               # service worker (cache first estáticos, network first html)
    │   └── icons/              # íconos 192, 512 y apple-touch-icon
    └── src/
        ├── main.jsx            # I18nProvider, detección de primera visita y registro del sw
        ├── App.jsx             # estado global: sesión, roles, citas, navegación y uso
        ├── i18n.jsx            # textos en es, qu, ay y en + LanguageSwitcher
        ├── index.css           # variables de tema (claro/oscuro) y estilos
        ├── assets/lulu-icon.png
        ├── lulu/
        │   ├── knowledgeBase.js  # base normativa verificada (12 temas + info de la plataforma)
        │   └── engine.js         # búsqueda local (RAG) y modo IA opcional
        ├── hooks/useSpeech.js    # dictado y lectura en voz alta
        ├── data/
        │   ├── lawyers.js        # 5 abogados ficticios, especialidades e idiomas
        │   ├── lawyerStore.js    # abogados publicados desde el panel (localStorage)
        │   ├── sraRegistry.js    # registro de abogados SIMULADO
        │   ├── appointments.js   # citas guardadas (localStorage)
        │   ├── appointmentChecklist.js # checklist local de la agenda profesional
        │   ├── auth.js           # cuentas demo y sesión local
        │   ├── chatHistory.js    # historial local por persona común
        │   ├── usage.js          # métricas locales del dashboard admin
        │   ├── adminStore.js     # auditoría, roles, alertas y datos administrativos demo
        │   ├── userPortal.js     # casos, documentos y preferencias locales por cuenta
        │   ├── favorites.js      # abogados guardados (localStorage)
        │   └── mapPlaces.js      # lugares legales cercanos (Overpass API)
        ├── utils/format.js       # fechas, Bs., comisión (COMMISSION_RATE = 0.07), iniciales
        └── components/
            ├── Header.jsx, BottomNav.jsx, WelcomeScreen.jsx
            ├── CardStack.jsx, LawyerCard.jsx, ActionButtons.jsx, EmptyState.jsx, Avatar.jsx, VerifiedBadge.jsx
            ├── LawyersScreen.jsx   # filtros, perfil del abogado, cita y pago simulado
            ├── FakeQR.jsx          # QR falso de prueba
            ├── LawyerPanel.jsx     # verificación, perfil y tarifa, publicar
            ├── AuthScreen.jsx      # inicio de sesión y creación de cuentas demo
            ├── LuluScreen.jsx      # chat con citas, voz e historial local
            ├── ProfileScreen.jsx   # perfil y conexión al panel administrativo
            ├── AdminDashboard.jsx  # doce módulos de administración local
            ├── AdminDashboard.css # estilos responsivos del panel admin
            ├── UserPortal.jsx      # módulos personales de la persona común
            ├── UserPortal.css      # estilos responsivos del portal personal
            ├── InfoScreen.jsx      # privacidad y seguridad, ayuda y soporte
            └── MapView.jsx         # mapa de tribunales, notarías y abogados
```

### Datos que se guardan en el dispositivo

Todo usa claves `ama-llulla-*` en `localStorage`: cuentas y sesión de demostración, chats, citas,
favoritos, idioma, métricas de uso, abogados publicados y estado administrativo. Desde Perfil → privacidad y seguridad se
puede borrar todo. No uses contraseñas reales en esta demo local.

El mapa usa las teselas de OpenStreetMap y la API de Overpass. Son servicios gratuitos con sus propias
políticas y límites de uso. La ubicación solo se pide al tocar "mi ubicación".

---

## Aviso legal

- **Los abogados, las matrículas y el registro de abogados son ficticios.** La verificación en el
  Registro Público de la Abogacía es una simulación para la demo.
- **Los pagos son simulados:** no se cobra nada y el QR de prueba no sirve para pagar.
- **Las respuestas de Lulu son orientativas** y no reemplazan el asesoramiento de un abogado. Las
  normas citadas se revisaron en lexivox.org, pero deben validarlas abogados antes de cualquier uso
  real.
- Las traducciones al quechua y al aymara son preliminares y deben revisarlas hablantes nativos.

## Anexos
[Inicio de session](../../../Pictures/Screenshots)
![abogado](<Captura de pantalla 2026-12-09 122038.png>)
![usuario](<Captura de pantalla 2026-12-09 121955.png>)
![extra](<Captura de pantalla 2026-12-09 121935.png>)