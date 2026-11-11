# MEMORY.md — Diario de Estudio
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Versión funcional con `index.html`, `styles.css` y `app.js` (abrible con doble clic).
- Formulario de sesiones con fecha editable, tema y minutos guardados en `localStorage`.
- Cálculo de racha activa según fecha local del usuario.
- Reloj Flip Clock minimalista en cabecera (solo botón de pantalla completa).
- Pantalla completa con gestión cromática exacta de Flocus (`flocus.com/online-flip-clock`):
  - Adaptación cromática armónica: si el fondo es `#FFD1BB`, el recuadro que rodea los números es `#FFBA99` y los números van en blanco (`#FFFFFF`).
  - Los botones de pantalla completa (`Color`, `Segundos`, `Salir`) y el menú emergente se adaptan dinámicamente al color del recuadro (`#FFBA99`) con texto blanco y sombras sutiles que garantizan accesibilidad WCAG.
  - Conversión matemática HSL para cualquier color libre (mantiene tono/saturación y reduce luminosidad para el recuadro).
  - Al dejar quieto el ratón, se ocultan tanto los botones como las etiquetas `HORAS`, `MIN`, `SEG` y el puntero del ratón (`cursor: none`), mostrando únicamente las tarjetas en pantalla.
  - Controles ubicados abajo centrados con menú emergente hacia arriba.
  - Conmutador para poner o quitar segundos.
- Chatbot "Consejero de Estudio" integrado con Gemini API (`gemini-3.5-flash-lite`).

## Decisiones (y por qué)
- Derivación HSL monocromática: vincula matemáticamente el fondo con el recuadro (ej. `#FFD1BB` -> `#FFBA99`) logrando la misma armonía visual de Flocus.
- Accesibilidad con sombra de texto ambiental: los números en blanco destacan con nitidez sobre cualquier tarjeta pastel o coloreada sin perder legibilidad.
- Unificación de controles: los botones usan las variables del recuadro para que toda la interfaz pertenezca al mismo universo de color.
- Persistencia en `localStorage`: guarda tema y estado de segundos.

## Aprendizajes y errores a evitar
- NUNCA guardar claves de API ni credenciales sensibles dentro de `MEMORY.md`.
- Evitar `Date.toISOString()` para rachas o reloj local.

## Próximos pasos
- Evaluar futuras mejoras solicitadas por el usuario.
