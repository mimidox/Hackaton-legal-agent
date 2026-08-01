# ⚖️ Ama Llulla — Demo Frontend

Demo interactiva tipo "Tinder de abogados" para **Ama Llulla**, la plataforma de
justicia accesible en Bolivia. Este entregable implementa el loop completo de
8 pasos (setup, header, cards, stack, swipe, botones de acción, nav inferior
y estado vacío) usando **React + Vite**, sin backend ni frameworks externos
de UI.

> 🧪 Es una demo estática: todos los datos de abogados están hardcodeados en
> `frontend/src/data/lawyers.js`. No hay llamadas a ningún servidor.

---

## 1. Requisitos

- **Node.js** 18 o superior + npm (para el frontend en React).
- **Python** 3.10+ (opcional, solo si vas a preparar el entorno virtual para
  el backend futuro descrito en el pitch — ver sección 3).

---

## 2. Levantar el frontend (React + Vite)

```powershell
# 1. Entrar a la carpeta del frontend
cd frontend

# 2. Instalar dependencias
npm install

# 3. Levantar el servidor de desarrollo
npm run dev
```

Esto abre el servidor en **http://localhost:5173**. Para verlo como app
móvil, abre las DevTools del navegador y activa el modo responsive
(ancho ≤ 380px), o entra desde el celular usando la IP de tu máquina que
Vite imprime en consola (`--host` ya está habilitado en `vite.config.js`).

### Build de producción

```powershell
cd frontend
npm run build      # genera frontend/dist
npm run preview    # sirve el build de producción localmente
```

---

## 3. Entorno virtual de Python (PowerShell)

Este demo **no necesita Python para funcionar** (es 100% frontend), pero se
deja el entorno preparado para cuando se conecte el backend real (Azure
Container Apps / API descrita en el pitch), y para mantener la misma
convención en todos los proyectos del equipo.

```powershell
# 1. Crear el entorno virtual en la raíz del proyecto
python -m venv venv

# 2. Activar el entorno virtual
.\venv\Scripts\Activate.ps1

# Si PowerShell bloquea la ejecución de scripts, corre esto una sola vez
# (como administrador) y vuelve a intentar activar el entorno:
# Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser

# 3. Instalar dependencias (actualmente vacío, ver requirements.txt)
pip install -r requirements.txt

# 4. Para salir del entorno virtual
deactivate
```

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
