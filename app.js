// =============================================================================
// Diario de Estudio - Lógica de la aplicación
// =============================================================================

// Clave única para guardar y leer los datos en el navegador (localStorage)
const STORAGE_KEY = 'diario_estudio_sesiones';

// Referencias a los elementos del DOM que vamos a utilizar
const form = document.getElementById('formulario-sesion');
const inputFecha = document.getElementById('fecha');
const inputTema = document.getElementById('tema');
const inputMinutos = document.getElementById('minutos');
const rachaDias = document.getElementById('racha-dias');
const rachaMensaje = document.getElementById('racha-mensaje');
const listaSesiones = document.getElementById('lista-sesiones');
const estadoVacio = document.getElementById('estado-vacio');
const totalSesiones = document.getElementById('total-sesiones');

// Referencias a los elementos del Chatbot de Consejos de Estudio
const chatMensajes = document.getElementById('chat-mensajes');
const formularioChat = document.getElementById('formulario-chat');
const chatInput = document.getElementById('chat-input');
const chatSubmit = document.getElementById('chat-submit');
const btnLimpiarChat = document.getElementById('btn-limpiar-chat');

// Configuración de la API de Gemini
const GEMINI_API_KEY = 'TU_CLAVE_API_AQUI'; // Reemplaza con tu propia clave de Gemini (no incluir en el repositorio)
const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

// Instrucción de sistema para orientar las respuestas del tutor de estudio
const INSTRUCCION_SISTEMA = `Eres un tutor y consejero pedagógico experto para la aplicación 'Diario de Estudio'. Tu objetivo es aconsejar y motivar a estudiantes con técnicas prácticas de estudio (como Pomodoro, Active Recall, Repetición Espaciada, Cornell, Feynman), gestión del tiempo, concentración, superación de la procrastinación y hábitos saludables.
Da siempre respuestas concisas, empáticas y estructuradas con viñetas o pasos prácticos en español. Evita textos excesivamente largos para no saturar al estudiante.`;

// Historial de la conversación para mantener el contexto de la sesión
let historialChat = [];

// =============================================================================
// Funciones de fechas (siempre usando la fecha local del usuario, nunca UTC)
// =============================================================================

/**
 * Convierte un objeto Date a formato 'YYYY-MM-DD' usando la hora local.
 */
function formatearFechaLocal(date) {
  const anio = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const dia = String(date.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

/**
 * Formatea una fecha 'YYYY-MM-DD' a un formato legible en español.
 * Ejemplo: '2026-11-04' -> '4 nov 2026'
 */
function formatearFechaVisual(fechaStr) {
  const [anio, mes, dia] = fechaStr.split('-').map(Number);
  // Se crea la fecha usando el constructor local (los meses en JS van de 0 a 11)
  const fecha = new Date(anio, mes - 1, dia);

  return fecha.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// =============================================================================
// Persistencia en localStorage
// =============================================================================

/**
 * Recupera las sesiones guardadas en localStorage.
 */
function cargarSesiones() {
  try {
    const guardadas = localStorage.getItem(STORAGE_KEY);
    return guardadas ? JSON.parse(guardadas) : [];
  } catch (error) {
    console.error('Error al leer de localStorage:', error);
    return [];
  }
}

/**
 * Guarda las sesiones en localStorage.
 */
function guardarSesiones(sesiones) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sesiones));
  } catch (error) {
    console.error('Error al guardar en localStorage:', error);
  }
}

// =============================================================================
// Cálculo de la racha actual
// =============================================================================

/**
 * Calcula los días consecutivos de racha.
 * Reglas:
 * 1. Un día cuenta si tiene al menos una sesión.
 * 2. La racha son los días consecutivos con sesión que terminan hoy.
 * 3. Si hoy no has estudiado pero ayer sí, la racha sigue viva: no se rompe hasta que termina el día.
 * 4. Usa siempre la fecha local.
 */
function calcularRacha(sesiones) {
  if (!sesiones || sesiones.length === 0) {
    return { dias: 0, estado: 'sin_sesiones' };
  }

  // Creamos un conjunto (Set) con las fechas únicas en formato 'YYYY-MM-DD'
  const fechasUnicas = new Set(sesiones.map(s => s.fecha));

  const ahora = new Date();
  const hoyStr = formatearFechaLocal(ahora);

  const ayer = new Date(ahora);
  ayer.setDate(ayer.getDate() - 1);
  const ayerStr = formatearFechaLocal(ayer);

  const tieneHoy = fechasUnicas.has(hoyStr);
  const tieneAyer = fechasUnicas.has(ayerStr);

  let fechaInicio;
  let estado;

  if (tieneHoy) {
    // Si hoy ya se registró al menos una sesión, contamos hacia atrás desde hoy
    fechaInicio = new Date(ahora);
    estado = 'completada_hoy';
  } else if (tieneAyer) {
    // Si hoy aún no se estudia pero ayer sí, la racha sigue viva
    fechaInicio = new Date(ayer);
    estado = 'pendiente_hoy';
  } else {
    // Ni hoy ni ayer hay sesión: la racha es 0
    return { dias: 0, estado: 'rota' };
  }

  // Contamos los días consecutivos hacia atrás
  let racha = 0;
  const cursor = new Date(fechaInicio);

  while (true) {
    const claveFecha = formatearFechaLocal(cursor);
    if (fechasUnicas.has(claveFecha)) {
      racha++;
      // Retrocedemos un día
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return { dias: racha, estado: estado };
}

// =============================================================================
// Renderizado de la interfaz
// =============================================================================

/**
 * Actualiza la racha, la lista de sesiones y el contador total en pantalla.
 */
function render() {
  const sesiones = cargarSesiones();

  // 1. Actualizar contador de racha
  const resultadoRacha = calcularRacha(sesiones);
  rachaDias.textContent = resultadoRacha.dias;

  if (resultadoRacha.dias === 0) {
    rachaMensaje.textContent = '¡Registra tu estudio de hoy para iniciar tu racha!';
  } else if (resultadoRacha.estado === 'pendiente_hoy') {
    rachaMensaje.textContent = `¡Tu racha de ${resultadoRacha.dias} ${resultadoRacha.dias === 1 ? 'día' : 'días'} sigue viva! Registra tu sesión de hoy para no perderla.`;
  } else {
    rachaMensaje.textContent = `¡Racha al día! Has estudiado hoy.`;
  }

  // 2. Ordenar las sesiones de la más reciente a la más antigua
  const sesionesOrdenadas = [...sesiones].sort((a, b) => {
    // Primero ordenamos por fecha descendente
    if (b.fecha !== a.fecha) {
      return b.fecha.localeCompare(a.fecha);
    }
    // Si la fecha es la misma, la registrada más recientemente va primero
    return (b.id || 0) - (a.id || 0);
  });

  // 3. Actualizar la lista en el DOM
  listaSesiones.innerHTML = '';
  totalSesiones.textContent = `${sesionesOrdenadas.length} ${sesionesOrdenadas.length === 1 ? 'sesión' : 'sesiones'}`;

  if (sesionesOrdenadas.length === 0) {
    estadoVacio.style.display = 'block';
  } else {
    estadoVacio.style.display = 'none';

    sesionesOrdenadas.forEach(sesion => {
      const li = document.createElement('li');
      li.className = 'session-item';

      const infoDiv = document.createElement('div');
      infoDiv.className = 'session-info';

      const topicSpan = document.createElement('span');
      topicSpan.className = 'session-topic';
      topicSpan.textContent = sesion.tema;

      const dateSpan = document.createElement('span');
      dateSpan.className = 'session-date';
      dateSpan.textContent = formatearFechaVisual(sesion.fecha);

      infoDiv.appendChild(topicSpan);
      infoDiv.appendChild(dateSpan);

      const minutesSpan = document.createElement('span');
      minutesSpan.className = 'session-minutes';
      minutesSpan.textContent = `${sesion.minutos} min`;

      li.appendChild(infoDiv);
      li.appendChild(minutesSpan);

      listaSesiones.appendChild(li);
    });
  }
}

// =============================================================================
// Reloj Flip (Flip Clock) en tiempo real - Estilo Flocus
// =============================================================================

// Claves de almacenamiento local para el reloj
const STORAGE_CLOCK_THEME_KEY = 'reloj_tema_flocus';
const STORAGE_CLOCK_SECONDS_KEY = 'reloj_mostrar_segundos';

/**
 * Paletas de colores oficiales Flocus / Minimalistas:
 * El fondo tiñe la pantalla, las tarjetas adoptan un color armónico suave (idéntico arriba y abajo, diseño flat minimalista)
 * y los números van en blanco puro (#FFFFFF).
 * El tema por defecto es 'minimal-sky' inspirado en la estética limpia y minimalista.
 */
const TEMAS_FLOCUS = {
  'minimal-sky': {
    nombre: 'Minimal Sky',
    bgPantalla: '#D5EEFD',
    bgTarjeta: '#9DD5EA',
    bgInferior: '#9DD5EA',
    colorTexto: '#FFFFFF'
  },
  'peach-flocus': {
    nombre: 'Peach Sunset',
    bgPantalla: '#FFD1BB',
    bgTarjeta: '#FFBA99',
    bgInferior: '#FFBA99',
    colorTexto: '#FFFFFF'
  },
  'sage-matcha': {
    nombre: 'Sage Matcha',
    bgPantalla: '#DDE5B6',
    bgTarjeta: '#BED097',
    bgInferior: '#BED097',
    colorTexto: '#FFFFFF'
  },
  'sky-blue': {
    nombre: 'Sky Blue',
    bgPantalla: '#D0E3F5',
    bgTarjeta: '#A8CAED',
    bgInferior: '#A8CAED',
    colorTexto: '#FFFFFF'
  },
  'lavender-mist': {
    nombre: 'Lavender Mist',
    bgPantalla: '#E4DBF5',
    bgTarjeta: '#C4B4E8',
    bgInferior: '#C4B4E8',
    colorTexto: '#FFFFFF'
  },
  'blush-rose': {
    nombre: 'Blush Rose',
    bgPantalla: '#FAD2E1',
    bgTarjeta: '#F1A5C1',
    bgInferior: '#F1A5C1',
    colorTexto: '#FFFFFF'
  },
  'butter-yellow': {
    nombre: 'Butter Yellow',
    bgPantalla: '#FDF0CD',
    bgTarjeta: '#F1D57F',
    bgInferior: '#F1D57F',
    colorTexto: '#FFFFFF'
  },
  'sand-cream': {
    nombre: 'Sand Cream',
    bgPantalla: '#EFE6DD',
    bgTarjeta: '#D0BDB0',
    bgInferior: '#D0BDB0',
    colorTexto: '#FFFFFF'
  },
  'dark-classic': {
    nombre: 'Dark Classic',
    bgPantalla: '#121212',
    bgTarjeta: '#242426',
    bgInferior: '#242426',
    colorTexto: '#FFFFFF'
  },
  'oled-black': {
    nombre: 'OLED Black',
    bgPantalla: '#000000',
    bgTarjeta: '#18181A',
    bgInferior: '#18181A',
    colorTexto: '#FFFFFF'
  },
  'midnight-navy': {
    nombre: 'Midnight Navy',
    bgPantalla: '#0F172A',
    bgTarjeta: '#1E293B',
    bgInferior: '#1E293B',
    colorTexto: '#FFFFFF'
  }
};

// Estado del conmutador de segundos (por defecto desactivado para estética minimalista limpia como la imagen)
let mostrarSegundos = false;

/**
 * Convierte un color HEX a HSL.
 */
function hexAHsl(hex) {
  const limpio = hex.replace('#', '');
  const r = parseInt(limpio.substring(0, 2), 16) / 255;
  const g = parseInt(limpio.substring(2, 4), 16) / 255;
  const b = parseInt(limpio.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

/**
 * Convierte valores HSL a código de color HEX.
 */
function hslAHex(h, s, l) {
  h = h / 360;
  s = s / 100;
  l = l / 100;

  function hue2rgb(p, q, t) {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  }

  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  const toHex = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Calcula la luminancia relativa de un color hexadecimal según la especificación WCAG 2.1.
 */
function calcularLuminanciaRelativa(hex) {
  const limpio = hex.replace('#', '');
  const r = parseInt(limpio.substring(0, 2), 16) / 255;
  const g = parseInt(limpio.substring(2, 4), 16) / 255;
  const b = parseInt(limpio.substring(4, 6), 16) / 255;

  const aR = r <= 0.03928 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4);
  const aG = g <= 0.03928 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4);
  const aB = b <= 0.03928 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4);

  return 0.2126 * aR + 0.7152 * aG + 0.0722 * aB;
}

/**
 * Determina el color del texto (#FFFFFF o #0F172A) que ofrece el mayor ratio de contraste WCAG.
 */
function obtenerColorTextoAccesible(colorFondoHex) {
  const L = calcularLuminanciaRelativa(colorFondoHex);
  const contrasteConBlanco = 1.05 / (L + 0.05);
  const contrasteConOscuro = (L + 0.05) / 0.05;

  return contrasteConBlanco >= contrasteConOscuro ? '#FFFFFF' : '#0F172A';
}

/**
 * Oscurece un color hexadecimal por un factor (0 a 1) para dar relieve mecánico a la solapa inferior.
 */
function oscurecerColor(hex, factor = 0.16) {
  const limpio = hex.replace('#', '');
  let r = parseInt(limpio.substring(0, 2), 16);
  let g = parseInt(limpio.substring(2, 4), 16);
  let b = parseInt(limpio.substring(4, 6), 16);

  r = Math.max(0, Math.floor(r * (1 - factor)));
  g = Math.max(0, Math.floor(g * (1 - factor)));
  b = Math.max(0, Math.floor(b * (1 - factor)));

  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Aplica un tema oficial Flocus al reloj, fondo de pantalla y botones en pantalla completa.
 */
function aplicarTemaFlocus(temaId) {
  const tema = TEMAS_FLOCUS[temaId] || TEMAS_FLOCUS['peach-flocus'];
  const reloj = document.getElementById('flip-clock');
  const container = document.getElementById('flip-clock-container');

  const bgInferior = tema.bgInferior || oscurecerColor(tema.bgTarjeta, 0.08);
  const bordeBoton = oscurecerColor(tema.bgTarjeta, 0.12);

  if (container) {
    container.style.setProperty('--flocus-bg-screen', tema.bgPantalla);
    container.style.setProperty('--flocus-bg-card', tema.bgTarjeta);
    container.style.setProperty('--flocus-bg-bottom', bgInferior);
    container.style.setProperty('--flocus-btn-border', bordeBoton);
    container.style.setProperty('--flocus-text', '#FFFFFF');
  }

  if (reloj) {
    reloj.style.setProperty('--flocus-bg-screen', tema.bgPantalla);
    reloj.style.setProperty('--flip-bg-top', tema.bgTarjeta);
    reloj.style.setProperty('--flip-bg-bottom', bgInferior);
    reloj.style.setProperty('--flip-text', '#FFFFFF');
    reloj.style.setProperty('--flip-divider', 'rgba(0, 0, 0, 0.18)');
  }

  // Actualizar indicador visual en el menú de muestras Flocus
  document.querySelectorAll('.pastel-swatch').forEach((swatch) => {
    if (swatch.dataset.theme === temaId) {
      swatch.classList.add('active');
    } else {
      swatch.classList.remove('active');
    }
  });

  try {
    localStorage.setItem(STORAGE_CLOCK_THEME_KEY, temaId);
  } catch (e) {
    console.error('Error al guardar tema Flocus:', e);
  }
}

/**
 * Aplica un color personalizado elegido por el usuario con el selector libre manteniendo la fórmula cromática de Flocus.
 */
function aplicarColorFondoPersonalizado(colorHex) {
  if (!colorHex) return;

  const reloj = document.getElementById('flip-clock');
  const container = document.getElementById('flip-clock-container');

  // Si el fondo es colorHex (ej: #FFD1BB):
  // Calculamos el recuadro reduciendo Lightness ~8% para que sea de la misma gama cromática (ej: #FFBA99)
  const hsl = hexAHsl(colorHex);
  let lTarjeta, lInferior;

  if (hsl.l > 40) {
    lTarjeta = Math.max(15, hsl.l - 8);
    lInferior = Math.max(10, hsl.l - 14);
  } else {
    lTarjeta = Math.min(85, hsl.l + 8);
    lInferior = Math.max(5, hsl.l + 2);
  }

  const bgTarjeta = hslAHex(hsl.h, hsl.s, lTarjeta);
  const bgInferior = hslAHex(hsl.h, hsl.s, lInferior);
  const bordeBoton = oscurecerColor(bgTarjeta, 0.12);
  const textoNumeros = '#FFFFFF';

  if (container) {
    container.style.setProperty('--flocus-bg-screen', colorHex);
    container.style.setProperty('--flocus-bg-card', bgTarjeta);
    container.style.setProperty('--flocus-bg-bottom', bgInferior);
    container.style.setProperty('--flocus-btn-border', bordeBoton);
    container.style.setProperty('--flocus-text', textoNumeros);
  }

  if (reloj) {
    reloj.style.setProperty('--flocus-bg-screen', colorHex);
    reloj.style.setProperty('--flip-bg-top', bgTarjeta);
    reloj.style.setProperty('--flip-bg-bottom', bgInferior);
    reloj.style.setProperty('--flip-text', textoNumeros);
    reloj.style.setProperty('--flip-divider', 'rgba(0, 0, 0, 0.18)');
  }

  // Quitar estado activo de los presets
  document.querySelectorAll('.pastel-swatch').forEach((swatch) => {
    swatch.classList.remove('active');
  });

  try {
    localStorage.setItem(STORAGE_CLOCK_THEME_KEY, `custom:${colorHex}`);
  } catch (e) {
    console.error('Error al guardar color personalizado:', e);
  }
}

/**
 * Alterna la visibilidad de los segundos (poner o quitar).
 */
function alternarSegundos() {
  mostrarSegundos = !mostrarSegundos;
  actualizarVisibilidadSegundos();

  try {
    localStorage.setItem(STORAGE_CLOCK_SECONDS_KEY, mostrarSegundos ? '1' : '0');
  } catch (e) {
    console.error('Error al guardar preferencia de segundos:', e);
  }
}

/**
 * Actualiza las clases CSS y el texto del botón según el estado de los segundos.
 */
function actualizarVisibilidadSegundos() {
  const reloj = document.getElementById('flip-clock');
  const txtSegundos = document.getElementById('txt-toggle-seconds');

  if (reloj) {
    if (mostrarSegundos) {
      reloj.classList.remove('hide-seconds');
    } else {
      reloj.classList.add('hide-seconds');
    }
  }

  if (txtSegundos) {
    txtSegundos.textContent = mostrarSegundos ? 'Segundos: ON' : 'Segundos: OFF';
  }
}

// Control de inactividad de cursor en pantalla completa
let temporizadorInactividadFullscreen = null;

function registrarActividadUsuarioFullscreen() {
  const container = document.getElementById('flip-clock-container');
  const fsControls = document.getElementById('fullscreen-controls');
  const esFullscreen = document.fullscreenElement || (container && container.classList.contains('is-fullscreen'));

  if (!container || !esFullscreen) return;

  container.classList.add('user-active');
  if (fsControls) fsControls.classList.add('visible');

  clearTimeout(temporizadorInactividadFullscreen);
  temporizadorInactividadFullscreen = setTimeout(() => {
    container.classList.remove('user-active');
    if (fsControls) fsControls.classList.remove('visible');

    // Cerrar el menú desplegable si expiró la inactividad
    const paletteMenu = document.getElementById('pastel-palette-menu');
    const btnPalette = document.getElementById('btn-fullscreen-palette');
    if (paletteMenu) paletteMenu.hidden = true;
    if (btnPalette) btnPalette.setAttribute('aria-expanded', 'false');
  }, 2500);
}

/**
 * Activa el modo de pantalla completa para el reloj flip.
 */
function activarPantallaCompletaReloj() {
  const container = document.getElementById('flip-clock-container');
  if (!container) return;

  if (container.requestFullscreen) {
    container.requestFullscreen().catch(() => {
      container.classList.add('is-fullscreen');
    });
  } else if (container.webkitRequestFullscreen) {
    container.webkitRequestFullscreen();
  } else {
    container.classList.add('is-fullscreen');
  }

  // Iniciar registro de actividad
  registrarActividadUsuarioFullscreen();
}

/**
 * Sale del modo pantalla completa del reloj.
 */
function salirPantallaCompletaReloj() {
  const container = document.getElementById('flip-clock-container');
  const fsControls = document.getElementById('fullscreen-controls');
  const paletteMenu = document.getElementById('pastel-palette-menu');
  const btnPalette = document.getElementById('btn-fullscreen-palette');

  if (document.fullscreenElement || document.webkitFullscreenElement) {
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  }

  if (container) {
    container.classList.remove('is-fullscreen');
    container.classList.remove('user-active');
  }

  if (fsControls) {
    fsControls.classList.remove('visible');
  }

  if (paletteMenu) {
    paletteMenu.hidden = true;
  }

  if (btnPalette) {
    btnPalette.setAttribute('aria-expanded', 'false');
  }

  clearTimeout(temporizadorInactividadFullscreen);
}

/**
 * Crea el controlador de animación de solapa para una tarjeta del reloj (horas, minutos o segundos).
 */
function crearControladorFlip(cardId) {
  const card = document.getElementById(cardId);
  if (!card) return null;

  const bgTop = card.querySelector('.flip-bg-top span');
  const bgBottom = card.querySelector('.flip-bg-bottom span');
  const flapTop = card.querySelector('.flip-flap-top span');
  const flapBottom = card.querySelector('.flip-flap-bottom span');

  let valorActual = null;

  return function actualizar(nuevoValor) {
    if (nuevoValor === valorActual) return;

    // Si es el primer arranque, mostramos los dígitos directamente sin animación
    if (valorActual === null) {
      bgTop.textContent = nuevoValor;
      bgBottom.textContent = nuevoValor;
      flapTop.textContent = nuevoValor;
      flapBottom.textContent = nuevoValor;
      valorActual = nuevoValor;
      return;
    }

    // Si el usuario prefiere movimiento reducido, actualizamos inmediatamente sin girar
    const prefiereMovimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefiereMovimientoReducido) {
      bgTop.textContent = nuevoValor;
      bgBottom.textContent = nuevoValor;
      valorActual = nuevoValor;
      return;
    }

    // 1. Asignamos los valores para el efecto mecánico de solapa:
    // El fondo superior ya muestra el nuevo número que se revelará
    bgTop.textContent = nuevoValor;
    // El fondo inferior conserva el número anterior hasta que caiga la solapa
    bgBottom.textContent = valorActual;
    // La solapa superior tiene el número anterior y gira hacia abajo (-90°)
    flapTop.textContent = valorActual;
    // La solapa inferior tiene el nuevo número y completa el giro (90° a 0°)
    flapBottom.textContent = nuevoValor;

    // 2. Reiniciamos la clase CSS de animación forzando un reflow
    card.classList.remove('flipping');
    void card.offsetWidth;
    card.classList.add('flipping');

    valorActual = nuevoValor;

    // 3. Al completarse los giros (500ms), consolidamos el valor en reposo
    setTimeout(() => {
      bgBottom.textContent = nuevoValor;
      flapTop.textContent = nuevoValor;
      card.classList.remove('flipping');
    }, 500);
  };
}

/**
 * Inicia el reloj de solapas y lo sincroniza con la hora local cada segundo.
 */
function iniciarFlipClock() {
  const clockContainer = document.getElementById('flip-clock');
  const actualizarHoras = crearControladorFlip('flip-hours');
  const actualizarMinutos = crearControladorFlip('flip-minutes');
  const actualizarSegundos = crearControladorFlip('flip-seconds');

  if (!actualizarHoras || !actualizarMinutos || !actualizarSegundos) return;

  function tick() {
    const ahora = new Date();
    const h = String(ahora.getHours()).padStart(2, '0');
    const m = String(ahora.getMinutes()).padStart(2, '0');
    const s = String(ahora.getSeconds()).padStart(2, '0');

    // Accesibilidad: actualizamos la hora para lectores de pantalla
    if (clockContainer) {
      clockContainer.setAttribute('aria-label', `Hora actual: ${h}:${m}:${s}`);
      clockContainer.setAttribute('datetime', `${h}:${m}:${s}`);
    }

    actualizarHoras(h);
    actualizarMinutos(m);
    actualizarSegundos(s);
  }

  // Primer tick inmediato para evitar retrasos visuales
  tick();

  // Actualización continua cada segundo
  setInterval(tick, 1000);
}

// =============================================================================
// Chatbot Consejero de Estudio (Integración con Gemini API)
// =============================================================================

/**
 * Escapa caracteres especiales de HTML para prevenir inyección de código.
 */
function escaparHTML(texto) {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Convierte un texto con formato Markdown básico a HTML accesible y estilizado.
 */
function formatearMarkdown(texto) {
  if (!texto) return '';

  // 1. Escapar HTML para seguridad
  let seguro = escaparHTML(texto);

  // 2. Código en línea `codigo`
  seguro = seguro.replace(/`([^`]+)`/g, '<code>$1</code>');

  // 3. Negrita (**texto** o __texto__)
  seguro = seguro.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  seguro = seguro.replace(/__([^_]+)__/g, '<strong>$1</strong>');

  // 4. Cursiva (*texto* o _texto_)
  seguro = seguro.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  seguro = seguro.replace(/_([^_]+)_/g, '<em>$1</em>');

  // 5. Listas y párrafos línea por línea
  const lineas = seguro.split('\n');
  let resultado = '';
  let enLista = false;
  let tipoLista = '';

  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i].trim();

    if (!linea) {
      if (enLista) {
        resultado += `</${tipoLista}>`;
        enLista = false;
        tipoLista = '';
      }
      continue;
    }

    const matchUl = linea.match(/^[-*]\s+(.*)$/);
    const matchOl = linea.match(/^\d+\.\s+(.*)$/);

    if (matchUl) {
      if (!enLista || tipoLista !== 'ul') {
        if (enLista) resultado += `</${tipoLista}>`;
        resultado += '<ul>';
        enLista = true;
        tipoLista = 'ul';
      }
      resultado += `<li>${matchUl[1]}</li>`;
    } else if (matchOl) {
      if (!enLista || tipoLista !== 'ol') {
        if (enLista) resultado += `</${tipoLista}>`;
        resultado += '<ol>';
        enLista = true;
        tipoLista = 'ol';
      }
      resultado += `<li>${matchOl[1]}</li>`;
    } else {
      if (enLista) {
        resultado += `</${tipoLista}>`;
        enLista = false;
        tipoLista = '';
      }
      resultado += `<p>${linea}</p>`;
    }
  }

  if (enLista) {
    resultado += `</${tipoLista}>`;
  }

  return resultado;
}

/**
 * Desplaza la vista del chat automáticamente hacia el último mensaje recibido.
 */
function scrollChatAlFinal() {
  if (chatMensajes) {
    chatMensajes.scrollTop = chatMensajes.scrollHeight;
  }
}

/**
 * Agrega visualmente una burbuja de mensaje enviada por el usuario.
 */
function agregarBurbujaUsuario(texto) {
  const bubbleDiv = document.createElement('div');
  bubbleDiv.className = 'chat-bubble user-bubble';

  const contentDiv = document.createElement('div');
  contentDiv.className = 'bubble-content';

  const p = document.createElement('p');
  p.textContent = texto;

  contentDiv.appendChild(p);
  bubbleDiv.appendChild(contentDiv);
  chatMensajes.appendChild(bubbleDiv);

  scrollChatAlFinal();
}

/**
 * Agrega visualmente una burbuja de mensaje con el consejo del tutor bot.
 */
function agregarBurbujaBot(contenidoHTML, esError = false) {
  const bubbleDiv = document.createElement('div');
  bubbleDiv.className = 'chat-bubble bot-bubble';

  const avatarDiv = document.createElement('div');
  avatarDiv.className = 'bubble-avatar';
  avatarDiv.setAttribute('aria-hidden', 'true');
  avatarDiv.textContent = esError ? '⚠️' : '💡';

  const contentDiv = document.createElement('div');
  contentDiv.className = 'bubble-content';
  if (esError) {
    contentDiv.innerHTML = `<p class="chat-error">${contenidoHTML}</p>`;
  } else {
    contentDiv.innerHTML = contenidoHTML;
  }

  bubbleDiv.appendChild(avatarDiv);
  bubbleDiv.appendChild(contentDiv);
  chatMensajes.appendChild(bubbleDiv);

  scrollChatAlFinal();
}

/**
 * Muestra el indicador animado de que el tutor está escribiendo / pensando.
 */
function mostrarIndicadorEscritura() {
  const bubbleDiv = document.createElement('div');
  bubbleDiv.className = 'chat-bubble bot-bubble';
  bubbleDiv.id = 'chat-typing-indicator';

  const avatarDiv = document.createElement('div');
  avatarDiv.className = 'bubble-avatar';
  avatarDiv.setAttribute('aria-hidden', 'true');
  avatarDiv.textContent = '💡';

  const contentDiv = document.createElement('div');
  contentDiv.className = 'bubble-content';
  contentDiv.innerHTML = `
    <div class="typing-dots" aria-label="El consejero de estudio está escribiendo...">
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    </div>
  `;

  bubbleDiv.appendChild(avatarDiv);
  bubbleDiv.appendChild(contentDiv);
  chatMensajes.appendChild(bubbleDiv);

  scrollChatAlFinal();
  return bubbleDiv;
}

/**
 * Elimina el indicador animado de escritura del DOM.
 */
function eliminarIndicadorEscritura() {
  const indicador = document.getElementById('chat-typing-indicator');
  if (indicador) {
    indicador.remove();
  }
}

/**
 * Envía la consulta a la API de Gemini preservando el contexto de la conversación.
 */
async function consultarGemini(mensaje) {
  // Añadimos el turno del usuario al contexto
  historialChat.push({
    role: 'user',
    parts: [{ text: mensaje }]
  });

  const payload = {
    systemInstruction: {
      parts: [{ text: INSTRUCCION_SISTEMA }]
    },
    contents: historialChat
  };

  const respuesta = await fetch(GEMINI_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!respuesta.ok) {
    const errorJson = await respuesta.json().catch(() => null);
    const mensajeError = errorJson?.error?.message || `Error HTTP ${respuesta.status}`;
    throw new Error(mensajeError);
  }

  const datos = await respuesta.json();
  const candidato = datos?.candidates?.[0];

  if (!candidato || !candidato.content || !candidato.content.parts) {
    throw new Error('No se recibió una respuesta válida de Gemini.');
  }

  // Obtenemos el texto uniendo todas las partes devueltas
  const textoGenerado = candidato.content.parts
    .map(p => p.text || '')
    .join('')
    .trim();

  // Guardamos la respuesta del modelo para turnos posteriores
  historialChat.push({
    role: 'model',
    parts: [{ text: textoGenerado }]
  });

  return textoGenerado;
}

/**
 * Procesa el envío de un mensaje en el chat (vía input manual o chip de sugerencia).
 */
async function procesarMensajeChat(mensajeTexto) {
  const mensajeLimpio = mensajeTexto.trim();
  if (!mensajeLimpio) return;

  // 1. Mostrar mensaje del usuario en pantalla
  agregarBurbujaUsuario(mensajeLimpio);

  // 2. Limpiar input y deshabilitar controles mientras responde
  chatInput.value = '';
  chatInput.disabled = true;
  chatSubmit.disabled = true;

  // 3. Mostrar indicador de "escribiendo..."
  mostrarIndicadorEscritura();

  try {
    const respuestaBot = await consultarGemini(mensajeLimpio);
    eliminarIndicadorEscritura();
    agregarBurbujaBot(formatearMarkdown(respuestaBot));
  } catch (error) {
    console.error('Error al consultar Gemini:', error);
    eliminarIndicadorEscritura();
    agregarBurbujaBot(
      `No se pudo conectar con el consejero de estudio (${escaparHTML(error.message)}). Por favor, comprueba tu conexión a internet e inténtalo de nuevo.`,
      true
    );
  } finally {
    // 4. Reactivar controles de entrada y enfocar el campo
    chatInput.disabled = false;
    chatSubmit.disabled = false;
    chatInput.focus();
  }
}

/**
 * Restablece la conversación al estado inicial de bienvenida.
 */
function reiniciarChat() {
  historialChat = [];
  chatMensajes.innerHTML = `
    <div class="chat-bubble bot-bubble">
      <div class="bubble-avatar" aria-hidden="true">💡</div>
      <div class="bubble-content">
        <p>¡Hola! 👋 Soy tu tutor de estudio con IA. ¿En qué tema, técnica o hábito de estudio te gustaría que te ayude hoy?</p>
      </div>
    </div>
  `;
  chatInput.value = '';
  chatInput.disabled = false;
  chatSubmit.disabled = false;
  chatInput.focus();
}

// =============================================================================
// Inicialización y eventos
// =============================================================================

document.addEventListener('DOMContentLoaded', () => {
  // Iniciar el reloj flip en la cabecera
  iniciarFlipClock();

  // Establecer la fecha de hoy por defecto en el campo de fecha
  const hoyStr = formatearFechaLocal(new Date());
  inputFecha.value = hoyStr;

  // Manejar el envío del formulario
  form.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const fecha = inputFecha.value;
    const tema = inputTema.value.trim();
    const minutos = parseInt(inputMinutos.value, 10);

    // Validación básica
    if (!fecha) {
      alert('Por favor, selecciona una fecha.');
      inputFecha.focus();
      return;
    }

    if (!tema) {
      alert('Por favor, escribe el tema de estudio.');
      inputTema.focus();
      return;
    }

    if (isNaN(minutos) || minutos <= 0) {
      alert('Los minutos deben ser un número mayor que 0.');
      inputMinutos.focus();
      return;
    }

    // Crear la nueva sesión
    const nuevaSesion = {
      id: Date.now(),
      fecha: fecha,
      tema: tema,
      minutos: minutos
    };

    // Guardar en localStorage
    const sesiones = cargarSesiones();
    sesiones.push(nuevaSesion);
    guardarSesiones(sesiones);

    // Limpiar campos del formulario manteniendo la fecha de hoy por defecto
    inputTema.value = '';
    inputMinutos.value = '';
    inputFecha.value = hoyStr;
    inputTema.focus();

    // Actualizar la interfaz
    render();
  });

  // Manejar el envío de mensajes en el chat
  if (formularioChat) {
    formularioChat.addEventListener('submit', (evento) => {
      evento.preventDefault();
      procesarMensajeChat(chatInput.value);
    });
  }

  // Manejar clic en los chips de sugerencias rápidas
  const chipsSugerencias = document.querySelectorAll('.chip-suggestion');
  chipsSugerencias.forEach((chip) => {
    chip.addEventListener('click', () => {
      const prompt = chip.getAttribute('data-prompt');
      if (prompt) {
        procesarMensajeChat(prompt);
      }
    });
  });

  // Manejar el botón para limpiar y reiniciar la conversación
  if (btnLimpiarChat) {
    btnLimpiarChat.addEventListener('click', () => {
      reiniciarChat();
    });
  }

  // ===========================================================================
  // Controles del Reloj Flip: Pantalla completa, paleta pastel y segundos
  // ===========================================================================
  const btnFullscreenClock = document.getElementById('btn-fullscreen-clock');
  const btnFullscreenPalette = document.getElementById('btn-fullscreen-palette');
  const pastelPaletteMenu = document.getElementById('pastel-palette-menu');
  const swatchesPastel = document.querySelectorAll('.pastel-swatch');
  const flipColorPicker = document.getElementById('flip-color-picker');
  const btnToggleSeconds = document.getElementById('btn-toggle-seconds');
  const btnExitFullscreen = document.getElementById('btn-exit-fullscreen');

  // 1. Activar pantalla completa
  if (btnFullscreenClock) {
    btnFullscreenClock.addEventListener('click', () => {
      activarPantallaCompletaReloj();
    });
  }

  // 2. Abrir / Cerrar el menú arcoíris de colores pastel dentro de pantalla completa
  if (btnFullscreenPalette && pastelPaletteMenu) {
    btnFullscreenPalette.addEventListener('click', (evento) => {
      evento.stopPropagation();
      const estaAbierto = !pastelPaletteMenu.hidden;
      pastelPaletteMenu.hidden = estaAbierto;
      btnFullscreenPalette.setAttribute('aria-expanded', String(!estaAbierto));
      // Mantener visibles los controles mientras interactúa
      registrarActividadUsuarioFullscreen();
    });

    // Cerrar el menú al hacer clic fuera del selector
    document.addEventListener('click', (evento) => {
      if (!pastelPaletteMenu.hidden && !evento.target.closest('.pastel-selector-wrapper')) {
        pastelPaletteMenu.hidden = true;
        btnFullscreenPalette.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 3. Selección de temas Flocus
  swatchesPastel.forEach((swatch) => {
    swatch.addEventListener('click', (evento) => {
      evento.stopPropagation();
      const temaId = swatch.getAttribute('data-theme');
      if (temaId) {
        aplicarTemaFlocus(temaId);
      }
      if (pastelPaletteMenu) {
        pastelPaletteMenu.hidden = true;
        if (btnFullscreenPalette) btnFullscreenPalette.setAttribute('aria-expanded', 'false');
      }
      registrarActividadUsuarioFullscreen();
    });
  });

  // 4. Selector de color libre arcoíris con contraste WCAG automático
  if (flipColorPicker) {
    const manejarColorCustom = (evento) => {
      aplicarColorFondoPersonalizado(evento.target.value);
      registrarActividadUsuarioFullscreen();
    };

    flipColorPicker.addEventListener('input', manejarColorCustom);
    flipColorPicker.addEventListener('change', manejarColorCustom);
  }

  // 5. Botón para poner o quitar los segundos
  if (btnToggleSeconds) {
    btnToggleSeconds.addEventListener('click', (evento) => {
      evento.stopPropagation();
      alternarSegundos();
      registrarActividadUsuarioFullscreen();
    });
  }

  // 6. Botón para salir de pantalla completa
  if (btnExitFullscreen) {
    btnExitFullscreen.addEventListener('click', () => {
      salirPantallaCompletaReloj();
    });
  }

  // 7. Salir de pantalla completa con la tecla Escape
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' || evento.key === 'Esc') {
      salirPantallaCompletaReloj();
    }
  });

  // 8. Ocultación del cursor y aparición de controles con el movimiento del ratón
  document.addEventListener('mousemove', registrarActividadUsuarioFullscreen);
  document.addEventListener('touchstart', registrarActividadUsuarioFullscreen, { passive: true });

  // 9. Sincronizar estado al salir de pantalla completa por otros medios
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
      salirPantallaCompletaReloj();
    }
  });

  // 10. Restaurar preferencias guardadas en localStorage
  const segundosGuardados = localStorage.getItem(STORAGE_CLOCK_SECONDS_KEY);
  if (segundosGuardados !== null) {
    mostrarSegundos = segundosGuardados === '1';
  }
  actualizarVisibilidadSegundos();

  const colorGuardado = localStorage.getItem(STORAGE_CLOCK_THEME_KEY);
  if (colorGuardado && colorGuardado.startsWith('custom:')) {
    const colorHex = colorGuardado.replace('custom:', '');
    if (flipColorPicker) flipColorPicker.value = colorHex;
    aplicarColorFondoPersonalizado(colorHex);
  } else {
    aplicarTemaFlocus(colorGuardado || 'minimal-sky');
  }

  // Render inicial al cargar la página
  render();
});

