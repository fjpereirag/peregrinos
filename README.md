# Peregrinos

Una peregrinación por Tierra Santa en 31 días, con fray Tomás. Cada persona empieza el día que quiera. Pensada para el móvil y para personas mayores.

- Web: https://fjpereirag.github.io/peregrinos/
- El camino empieza cuando cada uno pulsa «Empezar hoy». Al ganar la pieza de una etapa se abre la siguiente al momento; además, cada día que pasa abre otra. Las abiertas ya no se cierran.
- No se instala: basta con el enlace. El móvil solo recuerda por dónde va cada peregrino.
- Primero se ve el vídeo; al terminar, una pregunta. Al acertar se gana la pieza de ese día de la **Cruz de San Damián** (31 días, 31 piezas; la última es el rostro de Cristo). Si se falla, hay una pista y se vuelve a intentar.
- Las piezas se guardan en el navegador de cada persona. No hay cuentas ni se recoge ningún dato.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `datos.js` | Lugares, preguntas, respuestas, pistas y frases |
| `videos.js` | Qué etapas tienen ya vídeo |
| `video/`, `img/` | Vídeos ligeros (720 × 1280) y portadas, numerados por día |
| `piezas.js` | Forma de las 31 piezas |
| `img/fray-*.webp` | Fray Tomás caminante, en tres capas (cuerpo y pies) |
| `monumentos.js` | Un pequeño monumento dibujado por día |
| `textos.js` | Mensaje y oración de cada día (lo escribe `web_textos.py`) |
| `certificado.js` | Dibuja el certificado del peregrino en el propio móvil. Para verlo: `?previa=32` |
| `sw.js` | Solo retira la versión que antes se podía instalar |
| `app.js`, `estilo.css` | Calendario, vídeo, pregunta y puzle |

Imágenes de fray Tomás y voces creadas con IA. Letras Cormorant Garamond y Source Serif 4: licencia OFL.
