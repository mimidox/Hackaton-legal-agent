# ⚖️ Ama Llulla — Demo Frontend

Demo interactiva tipo "Tinder de abogados" para **Ama Llulla**, la plataforma de
justicia accesible en Bolivia. Este entregable implementa el loop completo de
8 pasos (setup, header, cards, stack, swipe, botones de acción, nav inferior
y estado vacío) usando **React + Vite**, sin backend ni frameworks externos
de UI.

> 🧪 Es una demo sin backend: los perfiles de abogados están hardcodeados en
> `frontend/src/data/lawyers.js`. El mapa usa OpenStreetMap y consulta lugares
> legales cercanos mediante Overpass API, sin clave de acceso.

---

## Funciones implementadas

Funciones principales de la demo:
- Perfiles de abogados con precios públicos, verificación estatal, calificación y tags multilingües/accesibilidad
- IA Lulu con selector de idioma (español, quechua, aymara, inglés), cita normativa, botón para consulta por voz (próximamente)
- Mapa interactivo con OpenStreetMap, búsqueda de tribunales, notarías, abogados y defensorías, y ubicación opcional
- Directorio de abogados con reserva de citas y pago simulado; las citas confirmadas se guardan en el navegador
- Inclusión social: accesibilidad para usuarios rurales/periurbanos, soporte multilingüe, tags como online/presencial

El mapa usa las teselas de OpenStreetMap y Overpass API para consultar datos
comunitarios. Estos servicios gratuitos están sujetos a sus políticas y límites
de uso; la ubicación del dispositivo solo se solicita cuando se pulsa “Mi ubicación”.

---

## 1. Requisitos y inicio rápido

- **Node.js** 18 o superior + npm (para el frontend en React).
- **Python** 3.10+ (si vas a preparar el entorno virtual para backend).

### Iniciar entorno virtual (Python venv)

```powershell
cd C:\Users\xnoah\Documents\repos\Hackaton-legal-agent
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### Levantar el frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Esto abre el servidor en **http://localhost:5173**. Para verlo como app
móvil, abre las DevTools del navegador y activa el modo responsive (≤ 380px) o entra desde el celular usando la IP local (Vite imprime la IP en consola).

### Build de producción

```powershell
cd frontend
npm run build      # genera frontend/dist
npm run preview    # sirve el build de producción localmente
```

---

## 3. Empaquetar e instalar como app Android (PWA o APK)

### Opción 1: Progressive Web App (PWA)
- El frontend se puede instalar directamente en Android como "app" usando Chrome/Edge:
  1. Levanta el frontend (`npm run dev` o `npm run build`/`npm run preview`)
  2. Navega al sitio desde tu Android
  3. Usa la opción “Agregar a la pantalla de inicio”
  4. El icono quedará como app móvil, en pantalla completa
- Para funcionalidad extra (push, offline, splash), revisa [Vite PWA Plugin](https://vite-pwa-org.netlify.app/).

### Opción 2: Paquete APK nativo (Capacitor/Cordova)
- Si quieres una APK nativa para tienda/play store:
  - Instala [Capacitor](https://capacitorjs.com/) en el frontend:
    ```bash
    npm install @capacitor/core @capacitor/cli
    npx cap init
    npx cap add android
    npx cap copy android
    npx cap open android
    ```
  - Abre Android Studio, compila y firma tu APK
  - Puedes usar Cordova, Expo o Flutter WebView si prefieres otros wrappers

---

## 4. Estructura final del proyecto

```
ama-llulla/
├── README.md
├── requirements.txt          # dependencias Python (reservado para backend futuro)
├── .gitignore                # ignora venv/, node_modules/, dist/, etc.
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    ├── .gitignore
    └── src/
        ├── main.jsx           # entry point de React
        ├── App.jsx            # arma header + stack + botones + nav
        ├── index.css          # variables de tema, layout, componentes
        ├── data/
        │   └── lawyers.js     # datos de ejemplo (5 abogados)
        └── components/
            ├── Header.jsx        # logo, toggle día/noche, subtítulo
            ├── LawyerCard.jsx     # card individual (badge, avatar, tags, overlays)
            ├── CardStack.jsx      # stack tipo Tinder + lógica de swipe (pointer events)
            ├── ActionButtons.jsx  # botones ✗ / ⭐ / ♥
            ├── BottomNav.jsx      # nav inferior (explorar / lulu / mapa / perfil)
            └── EmptyState.jsx     # estado "no hay más abogados"
```

---

## 5. Qué implementa cada paso del loop

| Paso | Dónde vive |
|------|------------|
| 1. Estructura base + header + toggle día/noche | `Header.jsx`, `index.css` (`.light` / `.dark`) |
| 2. Card de abogado (badge, avatar, precio, rating, tags) | `LawyerCard.jsx`, `data/lawyers.js` |
| 3. Stack con z-index, scale y overlays ocultos | `CardStack.jsx` |
| 4. Swipe con pointer events (drag, rotación, umbral) | `CardStack.jsx` (`handlePointerDown/Move/Up`) |
| 5. Botones de acción (nope / super / like) | `ActionButtons.jsx` + métodos expuestos vía `ref` en `CardStack` |
| 6. Barra de navegación inferior | `BottomNav.jsx` |
| 7. Estado vacío + pulido de temas | `EmptyState.jsx`, variables CSS |
| 8. Refinamiento (user-select none, pointer capture, cubic-bezier) | `CardStack.jsx`, `index.css` |

---

## 6. Notas de diseño

- Colores exactos usados como variables CSS: `--pink #F25CCA`, `--blue #4167D9`,
  `--cyan #0DB3D9`, `--turq #29D9D9`, `--gold #FBBD48`.
- Tipografía: **Sora** (display, para logo/nombres/estado vacío) + **Inter**
  (texto general), cargadas vía Google Fonts en `index.html`.
- Tags usan `color-mix(in srgb, var(--blue) 15%, transparent)` para el fondo tintado.
- Todo el layout está pensado para `max-width: 380px`, sin scroll horizontal.
# Hackaton-legal-agent
