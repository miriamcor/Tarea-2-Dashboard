# MEMORY.md — Diario de Estudio
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Versión funcional con `index.html`, `styles.css` y `app.js` (abrible con doble clic).
- Formulario de sesiones con fecha editable, tema y minutos guardados en `localStorage`.
- Cálculo de racha activa según fecha local del usuario.
- Reloj Flip Clock con estética minimalista:
  - Tarjetas cuadradas con esquinas redondeadas suaves (`rounded`), sin muescas mecánicas invasivas, color plano unificado y división horizontal fina y sutil.
  - Tipografía sans-serif bold limpia y clara (números en blanco puro `#FFFFFF`).
  - Tema predeterminado pastel celeste limpio (`#D5EEFD` fondo, `#9DD5EA` tarjetas) fiel a la referencia visual.
  - En pantalla completa sin segundos: escala prominente de dos bloques de horas y minutos, ocultando los dos puntos separadores para máxima pureza visual.
  - Controles flotantes en pantalla completa que se desvanecen automáticamente tras inactividad.
- Chatbot "Consejero de Estudio" integrado con Gemini API (`gemini-3.5-flash-lite`).

## Decisiones (y por qué)
- Estética minimalista flat: reemplaza el acabado esqueumórfico (sombras duras, muescas marcadas y doble tono superior/inferior) por un diseño suave, limpio y moderno acorde con la referencia compartida por el usuario.
- Segundos por defecto en OFF en pantalla completa: replica exactamente la vista minimalista de 2 tarjetas (HH y MM) sin los dos puntos molestos.
- Unificación de controles: los botones usan las variables del recuadro para que toda la interfaz pertenezca al mismo universo de color.
- Persistencia en `localStorage`: guarda tema y estado de segundos.

## Aprendizajes y errores a evitar
- NUNCA borrar, renombrar ni eliminar `index.html` bajo ningún concepto (regla crítica: mantener siempre los 3 archivos base).
- NUNCA guardar claves de API ni credenciales sensibles dentro de `MEMORY.md`.
- Evitar `Date.toISOString()` para rachas o reloj local.

## Próximos pasos
- Evaluar futuras mejoras solicitadas por el usuario.
