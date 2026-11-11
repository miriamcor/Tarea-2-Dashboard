# DESIGN.md — Sistema de Design & Arquitectura Frontend

> **Versión:** 1.0.0  
> **Enfoque Principal:** UI tipo Editor / Terminal / Developer-First (Alta productividad y densidad de datos).  
> **Estándar de Accesibilidad:** WCAG 2.1 AA.  
> **Tipografía Base:** Geist & Geist Mono.  

---

## 1. Filosofía Visual y Accesibilidad (A11Y)

### Filosofía Visual
El sistema de diseño prioriza la **baja carga cognitiva, alta densidad informativa y precisión técnica**. Se inspira en interfaces de desarrollo avanzadas (IDEs y dashboards técnicos), eliminando adornos innecesarios en favor de una jerarquía clara basada en estructura tipográfica, bordes sutiles y contrastes matemáticos.

### Normas de Accesibilidad (WCAG 2.1 AA)
* **Contraste de Color:** Ratios mínimos de `4.5:1` para texto estándar y `3:1` para elementos de interfaz y texto grande.
* **Foco y Navegación:** Indicadores de foco (`focus-ring`) obligatorios con un anillo exterior de `2px` en color acento (`ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-neutral-950`).
* **Motion & Animaciones:** Respeto absoluto a la directiva CSS `prefers-reduced-motion: reduce`, desactivando transiciones pesadas cuando el usuario lo requiera.
* **Semántica HTML:** Uso estricto de elementos semánticos (`<nav>`, `<main>`, `<aside>`, `<header>`, `role="region"`) y etiquetas ARIA donde la interactividad compleja lo requiera.

---

## 2. Metodología de Color y Tokens Semánticos

La paleta se basa en un esquema de grises neutros equilibrados combinados con un acento **Índigo / Cobalto**, asegurando paridad total y contraste óptimo tanto en **Modo Claro** como en **Modo Oscuro**.

| Token Semántico | Modo Claro (`light`) | Modo Oscuro (`dark`) | Uso Principal |
| :--- | :--- | :--- | :--- |
| **`bg-canvas`** | `#F8FAFC` (Slate 50) | `#0A0A0A` (Neutral 950) | Fondo general de la aplicación |
| **`bg-surface`** | `#FFFFFF` (White) | `#171717` (Neutral 900) | Contenedores, tarjetas y paneles |
| **`bg-surface-subtle`** | `#F1F5F9` (Slate 100) | `#262626` (Neutral 800) | Filas alternas, hovers suaves |
| **`text-main`** | `#0F172A` (Slate 900) | `#FAFAFA` (Neutral 50) | Títulos y texto principal |
| **`text-muted`** | `#64748B` (Slate 500) | `#A3A3A3` (Neutral 400) | Metadatos, subtítulos, placeholders |
| **`border-default`** | `#E2E8F0` (Slate 200) | `#262626` (Neutral 800) | Separadores, bordes de inputs/tarjetas |
| **`primary`** | `#4F46E5` (Indigo 600) | `#6366F1` (Indigo 500) | Botones principales, enlaces, estados activos |
| **`primary-hover`** | `#4338CA` (Indigo 700) | `#818CF8` (Indigo 400) | Estado hover del color primario |

---

## 3. Tipografía (Geist & Geist Mono)

La escala tipográfica sigue una progresión modular estricta optimizada para lectura técnica rápida.

* **Fuente UI (General):** `Geist`, system-ui, -apple-system, sans-serif.
* **Fuente Datos / Código:** `Geist Mono`, ui-monospace, SFMono-Regular, monospace.

### Escala Tipográfica
* **`text-xs` / `font-mono`:** 12px / Line-height: 16px (Snippets de código, metadatos, tags)
* **`text-sm`:** 14px / Line-height: 20px (Texto de interfaz estándar, inputs, botones)
* **`text-base`:** 16px / Line-height: 24px (Cuerpo de texto principal)
* **`text-lg` / `font-semibold`:** 18px / Line-height: 28px (Subtítulos de sección)
* **`text-xl` / `font-bold`:** 20px / Line-height: 28px (Títulos de tarjetas y modales)
* **`text-2xl` / `font-bold`:** 24px / Line-height: 32px (Encabezados de vistas principales)

---

## 4. Espaciado, Layout y Arquitectura Responsive

### Sistema de Espaciado y Bordes
* **Grid Base:** Múltiplos de 4px / 8px (`p-2`, `p-4`, `gap-3`, etc.).
* **Border Radius:** Estilo fluido y modular con esquinas sutilmente redondeadas (`rounded-md` / `6px` para componentes interactivos, `rounded-lg` / `8px` para contenedores y tarjetas).
* **Elevaciones:** Uso mínimo de sombras (`shadow-sm`), prefiriendo contrastes limpios mediante bordes de `1px` (`border border-default`).

### Arquitectura de Navegación (Layout)
1. **Topbar Técnica:** Barra superior fija de altura contenida (`h-14`) que alberga el logo, breadcrumbs, búsqueda global (`Cmd+K`) y controles de perfil/tema.
2. **Sidebar Lateral Izquierda:** Panel lateral colapsable (`w-64` expandido, `w-16` contraído) para navegación de secciones y árbol de trabajo.
3. **Comportamiento Mobile-First (`< 768px`):** La Sidebar se oculta automáticamente transformándose en un *Drawer / Sheet* deslizable accesible desde la barra superior, priorizando el contenido en una sola columna fluida.

---

## 5. Core UI: Botones e Inputs

### Anatomía de Botones (Estilo Elevado con Inversión Semántica)
Los botones cuentan con sutiles elevaciones y retroalimentación interactiva basada en inversión rápida de color o transiciones de opacidad en estados hover/active.

```html
<!-- Botón Primario -->
<button class="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-md bg-indigo-600 text-white shadow-sm hover:bg-indigo-500 active:bg-indigo-700 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-neutral-950 disabled:opacity-50 disabled:cursor-not-allowed">
  Ejecutar Acción
</button>