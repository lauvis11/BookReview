# 📚 BookReview

> Plataforma editorial e interactiva para lectores: descubrí libros, filtrá por género, calificá, reseñá, llevá tu racha y estadísticas de lectura, y conversá con **Lib**, tu asistente de Inteligencia Artificial integrado.

![Licencia MIT](https://img.shields.io/badge/License-MIT-0e5146.svg)
![React](https://img.shields.io/badge/React-19-20232a?logo=react&logoColor=61dafb)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-18181b?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-00758f?logo=mysql&logoColor=white)

---

## 📖 Acerca del Proyecto

**BookReview** es una aplicación web full-stack pensada con estética editorial moderna (modo claro papel/bosque y modo oscuro carbón/dorado). Combina un catálogo completo con búsqueda universal, fichas detalladas de libros, biblioteca personal con seguimiento diario de páginas y estadísticas mensuales, panel de administración conectado a Google Books API, recuperación de contraseña por email y un asistente de lectura conversacional potenciado por **Google Gemini**.

---

## ✨ Características Principales

### 🌐 Experiencia Pública & Descubrimiento
* **Inicio Editorial (`/`):** Hero con búsqueda en tiempo real, sección curada **Los Best Sellers** (carrusel editorial en desktop y vista 1 a 1 en mobile), estanterías dinámicas (*Destacados*, *Agregados recientemente*, *Fantasía*), explorador de géneros y prompts directos para el asistente IA.
* **Catálogo Completo (`/catalog`):**
  * Sidebar sticky de filtros por género a la izquierda en desktop y drawer deslizable desde la derecha en mobile/tablet.
  * **Búsqueda universal automática:** un único buscador que encuentra coincidencias por título, autor, editorial o género sin tener que seleccionar manualmente el campo.
  * Vista por defecto ordenada por relevancia/recomendación y **paginación numerada (`1 2 3 4 5 … N`)** sobre `LIMIT`/`OFFSET` con cabeceras `X-Total-Pages` y `X-Total-Count`.
* **Detalle de Libro (`/books/:id`):** Portada y metadatos sincronizados, calificación comunitaria y personal, reseñas con *me gusta*, cambio de estado de lectura (*Por leer*, *Leyendo*, *Completado*), botón directo para preguntarle a **Lib** sobre ese libro y **calculadora de tiempo de lectura** con fecha estimada de finalización.

### 📚 Biblioteca Personal & Seguimiento (`/library`)
* Colecciones organizadas por favoritos y estado de lectura.
* **Progreso de lectura por libro:** registro rápido de páginas leídas, barra de avance visual y porcentaje completado.
* **Racha diaria y estadísticas mensuales:** seguimiento de días consecutivos leyendo, actividad de los últimos 7 días y gráfico interactivo de páginas leídas por mes.
* **Perfil de usuario (`/user/:id`):** resumen de actividad lectora, géneros favoritos, historial y edición de perfil.

### 🤖 Asistente IA "Lib" (Google Gemini)
* Integrado como panel lateral (*split-pane*) en desktop, drawer en mobile y modo expandido a pantalla completa.
* Respuestas en tiempo real con cadena de fallback de modelos Gemini, sugerencias rápidas y contexto automático del libro que estés viendo.

### 🔒 Autenticación, Recuperación & Seguridad
* Registro e inicio de sesión con correo electrónico, contraseñas hasheadas con **Bcrypt** y sesiones basadas en **JWT en cookies HTTP-only** con renovación automática (`refresh token`) ante respuestas `401`.
* **Recuperación de contraseña (`/recuperar-contrasena`):** envío de código de verificación por email mediante **Brevo**.
* Protección con `helmet`, `cors` restringido por origen, validación de esquemas con **Zod 4** y limitación de peticiones (`express-rate-limit`) global y específica para autenticación.

### 🛠️ Panel de Administración (`/admin`)
* Dashboard con métricas de la plataforma, gestión CRUD de libros con **búsqueda e importación directa desde Google Books API**, y administración de usuarios y roles.

### 🎨 Sistema Visual & Accesibilidad
* **Modo Claro y Modo Oscuro** persistido en `localStorage` con script anti-FOUC en `index.html`:
  * *Claro:* superficie crema papel (`#f8f7f2`), verde bosque (`#0e5146`) y acentos ámbar (`#c9833b` / `#edbd79`).
  * *Oscuro:* gris carbón neutro (`#121214` / `#18181b`), amarillo dorado predominante (`#edbd79`) y acentos sólidos en verde primario (`#0e5146`).
* Animaciones fluidas en GPU construidas con `motion` y `@animate-ui/react`, además de páginas editoriales de **Error Inesperado** (`ErrorBoundary`) y **404**.

---

## 💻 Stack Tecnológico

### Frontend (`FrontEnd/`)
| Tecnología | Uso |
| :--- | :--- |
| **React 19** & **Vite 8** | Interfaz SPA, code-splitting con `lazy()` y compilación rápida |
| **Tailwind CSS 4** (`@tailwindcss/vite`) | Sistema de tokens CSS y modo oscuro con `@custom-variant dark` |
| **React Router DOM 7** | Enrutamiento público, protegido y panel admin |
| **Motion** & **@animate-ui/react** | Micro-interacciones, transiciones de layout (`layoutId`) y drawers |
| **Axios** | Cliente HTTP con interceptores de auto-refresh de sesión |
| **Lucide React** | Iconografía consistente |

### Backend (`Backend/`)
| Tecnología | Uso |
| :--- | :--- |
| **Node.js 24** & **Express 5** | API REST modular (ES Modules) |
| **MySQL2** | Base de datos relacional (esquema normalizado en `Backend/db/`) |
| **@google/generative-ai** | Asistente conversacional **Lib** con streaming y fallback |
| **Google Books API** | Búsqueda e importación de libros desde `/admin/books` |
| **Brevo API** | Envío de correos de recuperación de contraseña |
| **Zod 4**, **JWT**, **Bcrypt**, **Helmet**, **express-rate-limit** | Validación, autenticación segura y hardening HTTP |

---

## 🗂️ Estructura del Proyecto

```text
Proyecto BookReview/
├── Backend/
│   ├── config/          # Conexión MySQL
│   ├── controllers/     # Controladores (book, auth, ai, reading, status, comment, rating, favorite, profile)
│   ├── db/              # Esquemas SQL versionados (001 a 004)
│   ├── middleware/      # verifyToken, verifyAdmin, errorHandler
│   ├── models/          # Consultas SQL parametrizadas
│   ├── routes/          # Definición de endpoints Express
│   ├── schemas/         # Validadores Zod
│   ├── services/        # Gemini AI, Brevo, Google Books
│   └── app.js           # Entrada del servidor Express (compatible local y Vercel)
├── FrontEnd/
│   ├── public/          # Assets estáticos e íconos
│   └── src/
│       ├── api/         # Módulos Axios (books, auth, ai, reading, favorites, status, etc.)
│       ├── components/  # layout/, books/, book-detail/, library/, Chat/, admin/, ui/
│       ├── context/     # AuthContext, AIChatContext, ThemeContext
│       ├── hooks/       # useAiChat, useSEO
│       ├── pages/       # Home, Catalog, BookDetail, Library, UserProfile, Auth, RecoverPassword, Admin*, ErrorPage, NotFound
│       ├── styles/      # chat.css, interactions.css
│       └── utils/       # editorialCovers, readingTrackerStore, revealMotion
└── README.md
```

---

## 🚀 Instalación y Ejecución Local

### Requisitos previos
* **Node.js** `>= 24.x`
* **pnpm** (`12.x`)
* Servidor **MySQL 8** en ejecución

### 1. Clonar el repositorio
```bash
git clone <url-del-repositorio>
cd "Proyecto BookReview"
```

### 2. Base de datos MySQL
Ejecutá en orden los scripts ubicados en `Backend/db/` sobre tu base de datos:
1. `001_schema_base.sql`
2. `002_schema_agregados_recientemente.sql`
3. `003_schema_progreso_lectura.sql`
4. `004_schema_recuperacion_contrasena.sql`

### 3. Configurar y ejecutar el Backend
```bash
cd Backend
pnpm install
```

Creá un archivo `Backend/.env` con las variables necesarias:
```env
PORT=1234
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=3306
DB_USER=tu_usuario
DB_PASSWORD=tu_password
DB_NAME=booksdb

SECRET_KEY=tu_secreto_jwt
REFRESH_SECRET_KEY=tu_secreto_refresh_jwt

GEMINI_API_KEY=tu_api_key_gemini
GEMINI_MODEL=gemini-2.5-flash

GOOGLE_BOOKS_API_KEY=tu_api_key_google_books

BREVO_API_KEY=tu_api_key_brevo
BREVO_SENDER_EMAIL=no-reply@tudominio.com
BREVO_SENDER_NAME=BookReview
```

Iniciá el servidor en modo desarrollo:
```bash
pnpm run dev:1
```

### 4. Configurar y ejecutar el Frontend
```bash
cd ../FrontEnd
pnpm install
```

Creá un archivo `FrontEnd/.env` (opcional si el backend corre en `http://localhost:1234`):
```env
VITE_API_URL=http://localhost:1234
```

Iniciá la app de desarrollo:
```bash
pnpm run dev
```

---

## 🗺️ Rutas del Frontend

| Ruta | Descripción | Acceso |
| :--- | :--- | :--- |
| `/` | Página de inicio editorial | Público |
| `/catalog` | Catálogo con sidebar de géneros, búsqueda universal y paginación | Público |
| `/books/:id` | Detalle del libro, reseñas, estado y calculadora de lectura | Público |
| `/user/:id` | Perfil público/personal del lector | Público |
| `/library` | Biblioteca personal, progreso por libro, racha y estadísticas | Autenticado |
| `/auth` | Inicio de sesión y registro | Público |
| `/recuperar-contrasena` | Recuperación de contraseña con código por email | Público |
| `/admin`, `/admin/books`, `/admin/users` | Panel de administración, catálogo/Google Books y usuarios | Admin |

---

## 📡 Endpoints Principales de la API

La documentación detallada de ejemplos de peticiones se encuentra en `Backend/api.http`:

| Base | Descripción |
| :--- | :--- |
| `/books` | Listado paginado con filtros combinables (`q`, `genre`, `title`, `author`, `editorial`, `page`, `limit`), `/featured`, `/recent`, detalle por ID, calificaciones y CRUD admin / importación Google Books |
| `/auth` | Registro, login, logout, refresh de token y flujo de recuperación de contraseña |
| `/user` | Consulta y edición de perfil de usuario y administración de usuarios |
| `/users` | Gestión de libros favoritos (autenticado) |
| `/status` | Estados de lectura por libro (*Por leer*, *Leyendo*, *Completado*) |
| `/reading` | Registro de páginas leídas, avance por libro, racha diaria y estadísticas mensuales |
| `/book` | Comentarios/reseñas de libros y likes |
| `/ai` | Conversación con el asistente **Lib** (Google Gemini) |

---

## 📄 Licencia

Este proyecto está bajo la licencia [MIT](https://choosealicense.com/licenses/mit/).
