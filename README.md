# Wilbuk

Aplicación web para la gestión de citas, clientes, servicios, horarios y recordatorios automáticos por WhatsApp.

## Stack

- React 19 + Vite
- Oxlint para análisis estático
- Prettier para formato
- React Router y FullCalendar
- API PHP en `https://kreandoapp.com/api/index.php`

## Requisitos

- Node.js 20 o superior
- npm

## Scripts

| Script                 | Descripción                                |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | Servidor de desarrollo con HMR             |
| `npm run dev:clean`    | Servidor de desarrollo limpiando caché     |
| `npm run build`        | Compila la aplicación para producción      |
| `npm run preview`      | Previsualiza la compilación de producción  |
| `npm run lint`         | Ejecuta Oxlint                             |
| `npm run format`       | Formatea el proyecto con Prettier          |
| `npm run format:check` | Verifica el formato sin modificar archivos |

## Variables de entorno

Copiá `.env.example` a `.env.local` y ajustá los valores necesarios:

```bash
cp .env.example .env.local
```

- `VITE_API_URL`: URL base de la API. Si no se define, se usa la URL de producción.

## Estructura

```text
src/
  assets/          Imágenes y recursos estáticos
  components/      Componentes reutilizables (auth, suscripción, layout, modales)
  config/          Configuración global (API)
  context/         Providers de tema e idioma
  hooks/           Lógica de sesión, autenticación, onboarding, suscripción y WhatsApp
  i18n/            Traducciones de la interfaz
  pages/           Una carpeta por pantalla de la aplicación
  styles/          Estilos globales y temas
```

Las pantallas viven en `src/pages` y se renderizan desde
`src/components/layout/AppPages.jsx` según `currentPage`.

### Módulo Agenda

```text
src/pages/agenda/
  Agenda.jsx
  Agenda.css
  components/
    CalendarGrid/
      index.jsx              Contenedor del calendario
      CalendarGrid.css
      api.js                 Llamadas HTTP del calendario
      constants.js           Valores compartidos
      components/            Vistas y piezas visuales
      hooks/                 Estado y lógica reutilizable
      utils/                 Funciones puras (fechas, horarios, empleados)
    AppointmentDialog/
    AppointmentPanel/
    NoCustomersDialog/
```

Convenciones del proyecto:

- Cada componente con carpeta propia expone su entrada en `index.jsx`.
- La lógica con estado reutilizable vive en `hooks/`.
- Las funciones puras viven en `utils/`.
- Las llamadas HTTP se centralizan en `api.js`.
- Los imports a carpetas se escriben explícitos con `/index.jsx`.

## Formato

El proyecto usa Prettier (`.prettierrc.json`) y `.editorconfig`. Antes de
commitear conviene ejecutar:

```bash
npm run format
npm run lint
```
