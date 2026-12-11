# GDD — Proyecto Tortuga
**Versión 0.2 · 10 de diciembre de 2026 · Documento de diseño inicial**

Nombre comercial pendiente. «Proyecto Tortuga» es únicamente un identificador de trabajo. Las decisiones de diseño acordadas se distinguen de las propuestas técnicas y parámetros que deberán probarse.

## 1. Visión del juego
Juego educativo de creación geométrica inspirado en LOGO, dirigido inicialmente a niños de primaria. El jugador controla una tortuga para construir figuras mediante instrucciones de movimiento, las personaliza y descubre una animación que utiliza su propia creación. Cada trabajo pasa a formar parte de un pequeño mundo persistente.

La programación es el medio para construir, no una prueba de memorización. El juego debe favorecer orientación espacial, secuencias, ángulos, distancias, reconocimiento de formas y resolución de problemas. La recompensa principal es ver cobrar vida lo construido.

**Principios de diseño**
- Mostrar el objetivo sin revelar el recorrido ni imponer una única solución.
- Ayudar a ejecutar decisiones, sin tomar esas decisiones por el jugador.
- Admitir aproximaciones geométricas razonables, sin exigir coincidencia exacta de píxeles.
- Conservar la geometría y personalización originales durante la animación y en el mundo.
- Mantener sesiones breves, controles táctiles sencillos y ausencia de presión por tiempo.

## 2. Flujo y navegación
1. **Inicio:** nombre del juego; acceso a Jugar, Mi mundo y Configuración.
2. **Catálogo:** aproximadamente diez desafíos ilustrados. Solo el primero está habilitado al comenzar; los demás se desbloquean secuencialmente. Los completados pueden revisitarse.
3. **Presentación:** mostrar la figura objetivo y una consigna breve. Al comenzar, conservar una miniatura en una esquina.
4. **Construcción:** lienzo inicialmente vacío, tortuga y controles. El niño realiza el recorrido que elija.
5. **Comprobación:** el niño solicita validar; si faltan condiciones, recibe una pista concreta y puede continuar. Si cumple, se habilita la decoración.
6. **Decoración:** seleccionar regiones cerradas y personalizarlas. El jugador decide cuándo terminar.
7. **Animación:** secuencia cuidada que transforma la creación real en una escena. Puede repetirse u omitirse sin perder el progreso.
8. **Finalización:** guardar el trabajo, incorporarlo a Mi mundo y desbloquear el siguiente desafío. Ofrecer volver al catálogo, visitar el mundo o continuar.

Estados sugeridos: HOME → CATALOG → INTRO → BUILD → DECORATE → REWARD → COMPLETE. SETTINGS y WORLD se acceden desde el inicio; guardar antes de abandonar una sesión es una propuesta del MVP. La validación fallida no cambia el estado BUILD.

## 3. Construcción y controles
El lienzo debe dominar la pantalla. Miniatura del objetivo en una esquina, controles agrupados abajo y herramientas contextuales cerca de la tortuga. Cuadrícula configurable. Priorizar móvil táctil; permitir ratón en escritorio.

| Acción | Comportamiento |
|---|---|
| Avanzar | Desplazamiento según orientación y distancia seleccionada. |
| Retroceder | Desplazamiento inverso sin modificar la orientación. |
| Girar | Rotación relativa, sin desplazamiento; ángulo libre y accesos rápidos. |
| Lápiz arriba/abajo | Alterna desplazamiento sin trazo y con trazo. |
| Deshacer / rehacer | Revierte o reaplica movimientos, giros y cambios de lápiz. |
| Comprobar | Evalúa la geometría actual, no la secuencia de órdenes. |
| Ayuda | Activa una pista puntual o una asistencia configurable. |

Repetir instrucciones y una interfaz de bloques editables quedan como extensiones. Registrar desde el inicio las instrucciones y sus parámetros para permitir reproducción y edición futura. Los movimientos confirmados deben quedar registrados; una vista previa no modifica el dibujo.

### 3.1 Transportador contextual
Al seleccionar Girar aparece un círculo graduado de 360° centrado en la posición actual de la tortuga. La marca 0° se alinea con su orientación al comenzar la operación. El niño arrastra alrededor del círculo o usa un control numérico; la tortuga rota en previsualización y una línea discontinua proyecta la dirección futura. Mostrar ángulo y sentido de giro. Confirmar o cancelar. Al confirmar desaparece el transportador; girar no dibuja.

Al seleccionar Avanzar o Retroceder, mostrar una guía de longitud y permitir ajustar la distancia antes de confirmar. No confundir alineación angular con llegada a un punto: la primera solo establece dirección.

### 3.2 Asistencia geométrica
Detectar vértices, centros de regiones cerradas, puntos medios e intersecciones de lo ya construido. Al orientar el rayo hacia una referencia cercana a su trayectoria, resaltar el punto y cambiar la apariencia de la guía (color y símbolo). Solo considerar puntos por delante de la tortuga. Si hay varios, mostrar los alineados sin declarar cuál es la solución correcta.

No revelar vértices inexistentes por defecto. La cima de un techo aún no dibujado debe decidirla el niño. Una pista explícita puede revelar un punto objetivo; una silueta fantasma completa se ofrece solo como opción. Ajuste magnético desactivado inicialmente; si se activa, informar del ajuste y mantener la orden y el trazo coherentes. Tolerancias de alineación en función de escala y tamaño de pantalla.

## 4. Validación geométrica
Evaluar propiedades y relaciones, no píxeles ni un orden fijo de instrucciones. Las figuras pueden tener distinto tamaño, posición y proporciones dentro de límites razonables. No se exige simetría si el desafío no la requiere. La orientación global debe respetar el significado del objeto (o normalizarse cuando proceda).

### 4.1 Primer desafío: casa
Objetivo mínimo: un cuadrado aproximadamente cerrado y un techo triangular unido a su lado superior. Una puerta o ventanas son opcionales. El techo puede ser más alto, bajo o ligeramente asimétrico. La base del triángulo puede ser el mismo segmento que el borde superior del cuadrado. Un techo desconectado, un contorno abierto fuera de tolerancia o un triángulo degenerado no completan el desafío.

| Regla | Parámetro inicial propuesto |
|---|---|
| Cierre | Hueco máximo del 5 % de la longitud de referencia. |
| Lados del cuadrado | Desviación máxima del 15 % respecto a la media. |
| Ángulos interiores | 90° ± 10°. |
| Techo | Tres lados, área no nula, cima por encima de la base y dentro de su proyección horizontal. |
| Unión | Extremos de la base del techo a menos del 5 % del lado del cuadrado. |
| Altura del techo | Entre 20 % y 110 % del lado, como rango inicial de prueba. |

Estas cifras no son requisitos pedagógicos validados. Ajustarlas con pruebas reales. No corregir silenciosamente el dibujo original: una unión aproximada puede cerrarse en la representación de regiones para rellenar, con un ajuste mínimo y visible si fuera necesario.

### 4.2 Algoritmo propuesto
1. Guardar cada segmento dibujado y las instrucciones de origen; excluir desplazamientos con lápiz levantado.
2. Unificar vértices cercanos con tolerancia, dividir segmentos en intersecciones y extremos superpuestos; conservar el original.
3. Construir un grafo planar de vértices y aristas, eliminar duplicados y detectar caras cerradas. Simplificar puntos colineales para clasificar polígonos.
4. Calcular propiedades: lados, ángulos, área, centroide, caja delimitadora y relaciones espaciales.
5. Buscar las figuras requeridas y sus conexiones; asignar roles semánticos (pared, techo, puerta, etc.).
6. Emitir resultado estructurado con reglas satisfechas y pistas de las pendientes. Rechazar falsos positivos como trazos desconectados o figuras degeneradas; permitir detalles adicionales razonables.

La detección de caras y roles es el mayor riesgo técnico. En el primer prototipo basta reconocer la casa, incluidas variantes de orden y segmentos compartidos; no construir un reconocedor universal. No se requiere IA. Separar los parámetros de cada desafío del código del evaluador.

Mensajes de ejemplo: «¡Ya tienes la base!», «Revisa si el techo se conecta con las paredes», «Te falta cerrar una figura». No mostrar una nota porcentual ni castigar intentos.

## 5. Decoración
Tras validar, sustituir los controles de tortuga por herramientas de decoración. Mantener intacta la geometría del niño. Seleccionar una región tocándola, indicar selección y ofrecer paleta de relleno. Permitir colorear pared, techo y puerta si existe; si el niño no dibujó una puerta, no agregarla automáticamente.

MVP: relleno, color y grosor de contorno; deshacer cambios; botón «Terminé». Los bordes compartidos deben tratarse de forma consistente. Las regiones pueden ser seleccionables aunque no tengan nombre semántico. La decoración no debe invalidar el dibujo.

Futuro: texturas, pegatinas, patrones, dibujos libres, accesorios y edición limitada de formas. No se requieren para comprobar el ciclo principal.

## 6. Animación: la recompensa
La animación debe ser cuidada, breve y sorprendente, no un simple mensaje de victoria. Debe utilizar los vectores y colores del niño, no sustituirlos por una ilustración genérica. Las escenas pueden incorporar elementos ambientales prediseñados sin atribuirlos al jugador.

### 6.1 Ejemplo: la casa
Guion propuesto de unos 10–12 segundos: la casa decorada se presenta en el centro; desciende suavemente hasta el terreno; otras instancias de la misma casa aparecen y forman un pueblo; cambia la luz, sale la luna y cruzan nubes; termina con «¡Has creado un pueblo! Siguiente desafío desbloqueado». La casa conserva su aspecto. El tiempo y el estilo final son propuestas, no decisiones cerradas.

### 6.2 Motor reutilizable
Operaciones básicas: trasladar, rotar alrededor de un pivote, escalar, clonar, mostrar/ocultar, variar opacidad, oscilar y cambiar ambiente. Permitir entrada y salida de pantalla, secuencias y acciones simultáneas, duración e interpolación. Añadir grupos y capas para fondo, terreno, objetos y primer plano. Las copias son instancias de un modelo, no nuevos trabajos completados.

Los objetos deben conservar partes independientes: aspas y cuerpo del molino, ruedas y carrocería, miembros del robot. El pivote puede derivarse de un centro geométrico o un anclaje definido por el desafío. Si una parte opcional falta, la animación debe funcionar sin ella. Para una primera entrega, animar la casa completa como grupo es suficiente.

Incluir saltar/repetir, ajuste de movimiento reducido y sonido opcional. El guardado no debe depender de ver toda la secuencia.

## 7. Catálogo inicial (propuesta)
El orden y las figuras exactas pueden cambiar tras las pruebas. Los modelos deben ser sencillos y representables con las herramientas disponibles.

| # | Figura | Aprendizaje | Recompensa |
|---|---|---|---|
| 1 | Casa | Cuadrado, triángulo, unión | Pueblo, luna y nubes |
| 2 | Árbol | Polígonos conectados | Crecimiento y bosque |
| 3 | Montañas | Repetición, composición | Aparece un paisaje |
| 4 | Estrella | Giros y simetría | Lluvia de estrellas |
| 5 | Molino | Centro y simetría | Aspas giratorias |
| 6 | Barco | Composición de polígonos | Navega y se balancea |
| 7 | Automóvil | Proporciones y ruedas | Recorre el camino |
| 8 | Robot | Agrupación y proporciones | Camina y saluda |
| 9 | Cohete | Simetría y composición | Despega hacia el cielo |
| 10 | Castillo | Composición compleja | Castillo y banderas |

Los círculos de las ruedas pueden aproximarse mediante polígonos regulares o una futura herramienta de arco. No introducir desafíos que exijan comandos aún no disponibles. La estrella y el molino necesitan pruebas específicas de dificultad.

## 8. Mi mundo y persistencia
Un escenario accesible fuera del desafío en el que aparecen los objetos creados. Inicialmente terreno y cielo sencillos; la casa agrega un pueblo, el árbol vegetación, las montañas un fondo, la estrella el cielo nocturno, el molino movimiento y así sucesivamente. Los elementos deben proceder de los trabajos guardados, con sus colores y geometría.

MVP: posiciones y escalas predeterminadas por desafío, movimientos ambientales sencillos, interacciones táctiles con las creaciones disponibles y acceso a la colección. Revisitar desafíos y guardar cambios; actualizar la instancia correspondiente sin duplicar desbloqueos. No se necesita editor libre del mundo en esta fase.

### 8.1 Interacciones con el mundo
Mi mundo no será únicamente una galería pasiva. El jugador podrá tocar sus propias creaciones para activar pequeñas animaciones o cambios de estado, sin necesidad de regresar al desafío.

| Creación | Interacción al tocar |
|---|---|
| Molino | Sus aspas comienzan a girar alrededor de su centro. |
| Casa | Se encienden sus luces. |
| Automóvil | Comienza a circular por el escenario. |
| Estrella | Provoca una lluvia de estrellas. |

Estas cuatro interacciones forman parte del diseño acordado. Reutilizar el motor de animación y las partes geométricas de las creaciones reales, conservando sus colores y proporciones. Como propuesta técnica, evitar activar múltiples copias simultáneas de la misma animación mediante toques repetidos y permitir volver a activar los efectos al concluir. Si la casa no tiene ventanas, representar la iluminación mediante un efecto ambiental sin añadir detalles permanentes al dibujo. Las interacciones no modifican la geometría guardada ni desbloquean niveles adicionales.

Incluir la interacción de la casa en el primer prototipo vertical; incorporar las demás conforme se habiliten sus desafíos. El objetivo es dar motivos para regresar al mundo sin convertirlo en un simulador complejo.

### 8.2 Guardado
Guardar localmente versión del esquema, progreso, instrucciones, segmentos, regiones, estilos, roles, anclajes y preferencias. Mantener borrador de trabajo separado del objeto completado. Al confirmar la decoración, persistir creación y desbloqueo de manera coherente; repetir la animación no debe duplicar entradas. Propuesta: localStorage para el prototipo, IndexedDB si crece el volumen. Sin cuentas ni servidor inicialmente; aclarar que borrar datos del navegador elimina el progreso local.

## 9. Configuración, experiencia y accesibilidad
| Preferencia | Valor inicial propuesto |
|---|---|
| Cuadrícula / transportador | Activados |
| Referencias geométricas | Activadas |
| Silueta fantasma | Desactivada |
| Ajuste magnético | Desactivado |
| Tolerancia | Flexible |
| Música / efectos | Activados, con control independiente |
| Animaciones | Activadas, con opción de omitir o reducir movimiento |

Diseño táctil con botones amplios, textos cortos, símbolos acompañados por etiquetas y avisos no dependientes solo del color. La interfaz debe adaptarse a distintas pantallas, sin que el transportador impida acceder a controles. Evitar temporizadores, vidas, anuncios y compras en el MVP. Dirección artística propuesta: papel limpio durante construcción y escena ilustrada cálida durante recompensa; no se ha decidido una estética definitiva.

## 10. Arquitectura técnica propuesta
Aplicación web móvil, JavaScript con Vite, SVG para geometría, CSS para interfaz. No requiere backend inicialmente. Separar los cálculos del renderizado para que puedan probarse sin navegador. SVG permite seleccionar regiones, agrupar y transformar piezas; si las escenas se vuelven muy densas, evaluar Canvas para el escenario, sin cambiar el modelo geométrico.

| Módulo | Responsabilidad |
|---|---|
| Game / Router | Estados, navegación, ciclo del desafío. |
| Turtle | Pose, lápiz, comandos, historial y previsualización. |
| Geometry | Segmentos, intersecciones, grafo, caras y referencias. |
| Validator | Reglas por desafío, tolerancias, roles y feedback. |
| Decorator | Selección de regiones y estilos. |
| Renderer | SVG, cámara, escalas y entrada táctil. |
| Animation | Línea de tiempo, transformaciones, grupos y pivotes. |
| World | Composición persistente, instancias e interacciones táctiles. |
| Storage | Esquema versionado, borradores y progreso. |
| Challenges | Definiciones declarativas, objetivos y escenas. |

### 10.1 Modelo de datos mínimo
- Command: tipo, distancia o ángulo, estado de lápiz cuando aplique.
- TurtlePose: x, y, heading, penDown. Elegir convención angular consistente; convertir al sistema SVG en el renderizador.
- Segment: id, puntos inicial/final, comando de origen.
- Region: id, contorno, centroide, estilo, rol opcional y referencias de aristas.
- Creation: id, challengeId, comandos, segmentos originales, regiones, grupos, anclajes, versión.
- Challenge: id, referencia visual, reglas, tolerancias, requisitos y definición de escena.
- Progress: desafíos desbloqueados, completados y preferencias.

La fuente de verdad es la geometría vectorial, no una captura de pantalla. El renderer no modifica el estado durante la vista previa. El historial debe reproducir un resultado determinista.

## 11. Plan de implementación y aceptación
**Fase A — Motor de tortuga.** Movimientos, lápiz, giro contextual, proyección, deshacer/rehacer, referencia visual separada. Pruebas de coordenadas y giros.

**Fase B — Casa y geometría.** Detectar regiones y referencias, validar variantes de la casa, mensajes de ayuda. Probar cuadrado y techo compartiendo arista, recorrido inverso, trazos subdivididos, pequeños huecos, techo desconectado y trazos extra.

**Fase C — Decoración.** Selección de regiones reales, cambios de estilo, persistencia de la geometría. Probar puerta ausente y bordes compartidos.

**Fase D — Recompensa.** Casa real trasladada y clonada, ambiente día/noche, nubes, reproducción y omisión. Verificar que todos los colores y proporciones persistan.

**Fase E — Flujo completo.** Inicio, catálogo, configuración, guardado, desbloqueo y mundo. Recargar el navegador y comprobar recuperación; repetir animación sin duplicar progreso. Verificar que tocar la casa en Mi mundo encienda sus luces sin alterar el dibujo guardado. Probar móvil y escritorio.

**Fase F — Expansión.** Incorporar las otras figuras una por una después de validar el ciclo con niños; añadir círculos, grupos y animaciones de partes cuando hagan falta. Verificar las interacciones del molino, automóvil y estrella en Mi mundo al incorporar sus desafíos.

Criterio de éxito del primer prototipo: un niño puede completar una casa sin calcar, resolver errores mediante pistas, decorar su creación, reconocerla en la animación y encontrarla luego en su mundo. Observar si desea continuar voluntariamente. No se han hecho pruebas de usuario todavía.

## 12. Decisiones pendientes y fuera de alcance
Nombre comercial, estilo gráfico y sonoro definitivo, edades exactas, duración de sesiones, orden de desafíos, márgenes de validación, controles de distancia y gesto de giro, nivel de ayuda inicial, comportamiento de edición posterior y estrategia de guardado a largo plazo. Confirmar mediante prototipo, no tratarlos como requisitos cerrados.

Fuera del MVP: multijugador, cuentas, nube, compras, física avanzada, editor libre de mundo, programación textual completa, reconocimiento arbitrario de dibujos y catálogo ampliado. No implementar los diez niveles antes de comprobar el ciclo de la casa.

**Directriz para Codex:** comenzar por un prototipo vertical de la casa. Mantener este GDD como referencia de producto; documentar decisiones técnicas aparte y no introducir mecánicas adicionales sin justificar su relación con el ciclo principal. Priorizar pruebas unitarias de geometría y una demostración funcional del flujo de principio a fin.
