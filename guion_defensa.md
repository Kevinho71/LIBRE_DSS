# Guion de defensa — todo lo que hay que decir y responder

Acompaña a `presentacion_defensa.html` (41 diapositivas; se navega con ← →, `F` pantalla completa, `P` exporta a PDF).
Todas las cifras salen de `docs/Postulacion.tex` tal como está hoy. **Antes de defender, verifica en el PDF recompilado** las marcadas con ⚠.

**Tiempo sugerido (25–30 min):** introducción y problema 4 min · objetivos y aporte 2 min · fundamentos ABC/EOQ/ROP 6 min · solución y arquitectura 4 min · usabilidad 3 min · validación retrospectiva 6 min · sostenibilidad, objetivos y cierre 4 min. Deja 10 min para preguntas.

---

## 0. Las cinco ideas que el tribunal debe llevarse

1. El problema no es la matemática (ABC, EOQ y ROP existen desde hace décadas), es que **no llegan al comerciante**.
2. Lo construido es **ingeniería y adopción**: los modelos no se modifican, se hacen usables desde el celular.
3. Es **usable**: SUS 76,7 (meta 68) y 87,5 % de tareas sin ayuda (meta 80 %).
4. El ahorro es **heterogéneo y se explica**: ahorra con proveedores locales y plazos cortos (Keimy Scent +15,8 %, El Tornillo +8,5 %); cuesta más con producto caro y entrega lenta (Pachiplac −1,7 %).
5. Los límites están **declarados**: n = 6, n = 3, ahorro contrafactual, producción en Railway.

---

## 1. Guion diapositiva por diapositiva

### Diapositiva 1 · Portada
> “Buenas tardes. Presento una plataforma que lleva tres modelos clásicos de inventario —ABC, EOQ y ROP— al celular de la micro y pequeña empresa boliviana, para que el comerciante sepa qué priorizar, cuánto pedir y cuándo pedir.”

### Diapositiva 2 · Contenido
> Nueve secciones, en el orden en que se hizo el trabajo; cada una abre con una diapositiva que solo lleva su título.

## Sección 1 · El problema y su diagnóstico

### Diapositiva 3 · Portada de sección
Solo el título. Una frase de enlace: qué sigue y por qué viene ahora.

### Diapositiva 4 · Tres preguntas
- Un comerciante con cuaderno sabe qué vendió ayer, pero no cuánto pedir mañana.
- Tres preguntas, tres herramientas: **¿qué vigilo más? → ABC; ¿cuánto pido? → EOQ; ¿cuándo pido? → ROP**.
- Idea clave: los modelos datan de 1913 (Harris). El vacío no es teórico: es de acceso.

### Diapositiva 5 · Problema
- Entre 2020 y 2023 cerraron más de 14.700 empresas en Bolivia; el **36 %** era comercio minorista (Rodríguez Vásquez, 2026). Es relevancia **absoluta** del sector, no fragilidad especial: el comercio pesa ~35 % del tejido formal (SEPREC, 2025).
- Problema central: **reabastecen sin sustento cuantitativo** → sobrestock o quiebres.
- Tres condiciones que lo sostienen: registro no sistematizado, formación cuantitativa limitada, ausencia de un medio accesible.
- Aclara: la evidencia del “registro no sistematizado” viene del caso Pachiplac (un negocio); no se generaliza su frecuencia.

### Diapositiva 6 · Estado del arte: herramientas actuales
- Tabla tomada del documento (Marco teórico, Estado del arte): nueve herramientas frente a la propuesta, en cuatro criterios: nivel gratuito y precio, acceso móvil, cálculo automático de ABC/EOQ/ROP y orientación a Latinoamérica o Bolivia.
- Lectura: las **gratuitas y móviles** (Loyverse, Treinta, Yimi) solo avisan por umbral fijo o dan reportes descriptivos; las que **calculan** algo parecido (Lokad, inFlow y, en parte, Zoho) son de pago y no están pensadas para Bolivia; las de **código abierto** (OpenBoxes, ERPNext) son gratuitas pero exigen autoalojarse y dejan el umbral en manos del usuario.
- Ninguna reúne los cuatro criterios a la vez; esa combinación es lo que ocupa la propuesta.
- Límite que debes decir: la comparación se hizo sobre documentación pública y precios de lista (2026); **no se probaron con comerciantes**, así que no se afirma que la propuesta se use mejor, solo que cubre un vacío funcional.

### Diapositiva 7 · Encuesta (n = 50: 30 Tarija, 20 Santa Cruz)
- 54 % solo usa cuaderno, 28 % hoja de cálculo sin automatizar, 10 % software, 8 % nada.
- 54 % ve el quiebre con impacto alto o muy alto; 68 % percibe dinero estancado “por si acaso”.
- Decisiones de diseño que salen de aquí: 58 % prefiere el celular → **mobile-first**; 80 % aceptaría registrar fotografiando el cuaderno → **ingesta por foto**; 74 % quiere explicación en español → **texto explicativo**; 76 % muestra disposición alta de adoptar.
- Instrumento: 12 preguntas cerradas + 5 abiertas (Anexo 4).

## Sección 2 · Objetivos

### Diapositiva 8 · Portada de sección
Solo el título. Una frase de enlace: qué sigue y por qué viene ahora.

### Diapositiva 9 · Objetivos
- Lee el objetivo general (“qué priorizar, cuánto pedir, cuándo pedir… sin formación matemática”).
- Menciona los 7 específicos de pasada; **su cumplimiento se marca en la sección 9**.

## Sección 3 · Fundamentos: ABC, EOQ, ROP y sistemas P/Q

### Diapositiva 10 · Portada de sección
Solo el título. Una frase de enlace: qué sigue y por qué viene ahora.

### Diapositiva 11 · ABC
- Fórmula: **V = D × C** (demanda anual por costo unitario). Se ordena de mayor a menor y se acumula: **A hasta 80 %, B hasta 95 %, C el resto**.
- Ejemplo ilustrativo (catálogo de 15 productos de ferretería): 6 productos A concentran **77,64 %** del valor; 5 B, 15,49 %; 4 C, 6,87 %.
- Uso real: el motor clasifica con las ventas del historial; el producto que **cruza** el umbral se queda en la clase superior (si el acumulado *antes* de sumarlo es menor que 80 %, es A); los empates se resuelven por identificador para que sea reproducible. ⚠ Con esa regla, el catálogo de ejemplo daría 7 productos A (81,56 %), no los 6 (77,64 %) de la tabla del documento: verifica esa diferencia antes de defender.
- Para qué sirve: enfocar el control y el capital en pocos productos y no gastar el mismo esfuerzo en los de impacto marginal.

### Diapositiva 12 · EOQ (la diapositiva interactiva)
- Fórmula: **EOQ = √(2·D·S / H)**, con H = i·C. D demanda anual, S costo de emitir un pedido, H costo anual de mantener una unidad.
- Intuición: pedir mucho cuesta guardar, pedir poco cuesta emitir pedidos; el total tiene un mínimo.
- **Ejemplo real (fierro 1/2″):** D = 6.000, S = Bs 150, C = Bs 65, H = Bs 13 → **EOQ = 372**. Ahí pedir cuesta Bs 2.419 y mantener Bs 2.418: se igualan, total Bs 4.837.
- Mueve el deslizador en vivo: con Q = 200 el total sube a Bs 5.800 (+Bs 963); con Q = 700, a Bs 5.836 (+Bs 999). El tribunal ve la curva en U.
- Uso real: i por defecto 20 % (configurable por producto), tope de capital Bs 15.000 por pedido y lote mínimo del proveedor.

### Diapositiva 13 · ROP
- Fórmulas: **ROP = d·L + SS** y **SS = Z·σd·√L**. d demanda diaria, L plazo del proveedor, σd variabilidad de la demanda, Z nivel de servicio.
- Intuición (el gráfico): el stock baja; al tocar el ROP se pide; durante los L días de entrega aún queda stock; el SS es el colchón contra la incertidumbre.
- Z por clase: **A = 2,33 (99 %), B = 1,65 (95 %), C = 1,28 (90 %)**.
- Ejemplo: fierro, d ≈ 16,4/día, L = 3 → d·L ≈ 49 unidades antes del colchón. (La σd del dibujo es ilustrativa; dilo.)
- Uso real: se evalúa tras cada salida (venta o merma) sobre la **posición de inventario** (stock + pedidos en tránsito) para no repetir alertas con un pedido ya en camino.

### Diapositiva 14 · Sistemas P y Q
- **Q (revisión continua):** al caer al ROP, pide el EOQ. Clases A y B.
- **P (revisión periódica):** cada R días repone hasta **T = d(R+L) + SS**. Clase C y, sobre todo, **proveedores con preventista**.
- **Lo que enseñó el campo:** con un ROP continuo, la alerta llegaba entre dos visitas del preventista y el producto se agotaba antes de la siguiente. Se añadió el calendario de pedido al motor. Es un aporte de ingeniería nacido de la validación.

## Sección 4 · Diseño y construcción de la solución

### Diapositiva 15 · Portada de sección
Solo el título. Una frase de enlace: qué sigue y por qué viene ahora.

### Diapositiva 16 · Arquitectura (planteada vs. construida)
- Objetivo: PWA React + AWS serverless (S3, CloudFront, Lambda Function URL) + Neon PostgreSQL con RLS + capa de IA externa (Gemini/OpenRouter).
- Principios: capas estrictas handler → service → repository → db; motor de funciones puras; Zod en cada borde; `empresaId` siempre del JWT.
- **Desviación declarada:** la cuenta de AWS no habilitó CloudFront. Se lanzó el **5-nov-2026 en Railway** (una sola aplicación que sirve API y PWA), conservando Neon y la capa de IA. Es el entorno de producción actual y el de las pruebas con usuarios. Dilo tú antes de que pregunten.

### Diapositiva 17 · Cómo se usaron realmente
Recorre el flujo de izquierda a derecha:
1. Captura: venta manual, foto del cuaderno o CSV.
2. Validación humana (HITL) obligatoria antes de guardar lo extraído.
3. Historial transaccional con llave de idempotencia (repetir una operación no duplica).
4. **Cada noche** el motor estima d y σd con una **ventana móvil de 90 días**.
5–7. ABC → Z por clase → EOQ, ROP o T, respetando el calendario del proveedor.
8. Alerta “pedir X unidades” con explicación en español.
- Reglas añadidas: **arranque en frío** en tres fases (menos de 30 días: Min/Max manual; 30 a 60 días: acumula métricas; 60 días y al menos 20 con venta: motor activo), tope de capital, lote mínimo, calendario del preventista.
- Principio: **la IA nunca calcula**; solo extrae datos de la foto o redacta la explicación. El cálculo es determinístico y la decisión de comprar es del comerciante (el sistema no crea órdenes de compra).
- Matiz honesto: las ventas están censuradas por los quiebres; el motor reconoce el tipo `venta_perdida` para no subestimar la demanda.

### Diapositiva 18 · Capturas
- Panel de alertas, ingesta por foto del cuaderno y el sistema en producción (URL visible). Más capturas en Anexos 2 y 3.

### Diapositiva 19 · Verificación
- **336 casos, 0 fallos** (backend 230 en 34 archivos; frontend 106 en 28), ejecutados el 27-nov-2026; salida en `docs/evidencia/`.
- El motor reproduce los valores del oráculo (la prueba de concepto) dentro de ±0,01 en el 100 % de los casos (7 suites, 47 casos).
- Integración contra la **base real**; aislamiento multiempresa con RLS: ninguna empresa ve registros de otra.
- CI: tipos, pruebas, seguridad y construcción; CD aplica migraciones versionadas.

## Sección 5 · Método y población de estudio

### Diapositiva 20 · Portada de sección
Solo el título. Una frase de enlace: qué sigue y por qué viene ahora.

### Diapositiva 21 · Población de estudio
- Cuatro estudios: observación directa (Pachiplac, Tarija); encuesta (50); usabilidad (6, La Ramada, Santa Cruz, 15-nov-2026); retrospectiva (3 negocios).
- Declara: muestras **por conveniencia** y de rubros afines; describen a estos participantes, no a toda la población de MyPEs.
- Alcance: compra-reventa con demanda independiente. Se excluyen perecederos (el EOQ clásico puede recomendar un lote que genera merma) y manufactura (exigiría lista de materiales).

#### Detalle: cómo se calculó la población y qué métodos se usaron
**Universo (para dimensionar, no para extrapolar)**
- Base empresarial formal (SEPREC, 30-sep-2025): **395.790** unidades; **307.152** (77,6 %) son unipersonales.
- Sector comercio (compra y venta al por mayor y menor): **136.559** unidades = **34,5 %** de la base formal.
- Peso demográfico (Censo 2024, INE): Tarija **4,72 %** (534.348 de 11.312.620 habitantes) y Santa Cruz **27,54 %** (3.115.386) = **32,26 %** del país.
- Universo referencial entre ambos departamentos: 136.559 × 0,3226 ≈ **44.000 comercios formales** (sin contar el comercio informal no censado). Es una cifra de contexto: **no habilita extrapolar** proporciones de la muestra.

**Muestra de la encuesta (n = 50)**
- **No probabilística, por conveniencia** (30 Tarija, 20 Santa Cruz), elegida por accesibilidad del investigador. Población objetivo: administradores o encargados de inventario de MyPEs de compra-venta de bienes no perecederos (ferreterías, librerías, electrodomésticos, distribuidoras minoristas).
- Por eso **no se aplicó fórmula de tamaño de muestra ni margen de error**: esos cálculos exigen selección aleatoria. Los resultados se leen como validación exploratoria y triangulada de requerimientos, no como inferencia poblacional.
- Mitigación: (i) triangulación con la observación directa de Pachiplac y con la magnitud de la informalidad nacional; (ii) preguntas abiertas junto a las cerradas; (iii) la estimación económica no depende de la encuesta, sino de la validación retrospectiva.

**Otras “poblaciones”**
- Usabilidad: **6 comerciantes** de La Ramada (Santa Cruz), el 15-nov-2026, por conveniencia y de rubros afines; el objetivo fijó un rango de 5 a 8 usuarios.
- Validación retrospectiva: **3 negocios** (Pachiplac, Keimy Scent, El Tornillo), elegidos por accesibilidad y por disponer de cuadernos de ventas; son tres casos, no una muestra.
- Transparencia: la propietaria de Pachiplac es familiar del autor; se declara, y el sesgo se controla con la observación no participativa y el registro documental.

**Métodos (qué se hizo y para qué)**
| Método | Para qué |
|---|---|
| Diseño: proyecto de grado de desarrollo tecnológico, enfoque aplicado y cuantitativo | Resolver un problema de adopción, no formular teoría nueva |
| Entrevistas y sondeos informales | Entender procesos de reabastecimiento y puntos de dolor |
| Observación directa no participativa (Pachiplac) | Documentar cómo se registra hoy el inventario y las ventas |
| Análisis documental | Extraer las fórmulas exactas de ABC, EOQ, ROP y P/Q |
| Encuesta estructurada (12 cerradas con escala Likert + 5 abiertas, técnica del embudo, Malhotra, 2008) | Validar requerimientos y priorizar el backlog |
| Prototipado iterativo con Scrum (revisión en cada sprint) | Construir y corregir el sistema con retroalimentación |
| Prueba de usabilidad: SUS, tasa de éxito, tiempo por tarea, observación | Medir si un comerciante opera el sistema desde su teléfono |
| Análisis retrospectivo contrafactual (simulación día a día de dos políticas sobre la misma demanda) | Estimar la diferencia de costo entre decisión empírica y motor |

## Sección 6 · Prueba de usabilidad

### Diapositiva 22 · Portada de sección
Solo el título. Una frase de enlace: qué sigue y por qué viene ahora.

### Diapositiva 23 · Tareas
- T1 crear cuenta 26,7 s · T2 registrar producto 28,5 s · T3 registrar venta 19,3 s · T4 fotografiar el cuaderno 13,0 s → **87,5 s en total** (límites de 120 a 240 s por tarea).
- Éxito sin ayuda: 21 de 24 (**87,5 %**); por tarea 83,3 %, 83,3 %, 100 %, 83,3 %. Con ayuda, las 24 se completaron.
- La foto fue la más rápida y la menos dispersa: respalda la decisión de ofrecerla como vía de registro.
- Cinco tropiezos, ninguno bloqueante: confusión costo/precio de venta, espacio final en el correo, foto muy cercana que cortó precios, ajustar precio en mostrador, campo de stock mínimo difícil de ubicar. **No se implementaron las mejoras** durante la evaluación.

### Diapositiva 24 · SUS
- Participantes: P1 85,0 · P2 82,5 · P3 65,0 · P4 72,5 · P5 67,5 · P6 87,5 → **promedio 76,7**, desviación 9,6, rango 65,0–87,5. Referencia 68 (Brooke, 1996; Bangor et al., 2008).
- Cuatro de seis superan 68; **P3 y P5 no**, y son quienes pidieron ayuda.
- ⚠ Si al revisar las hojas SUS escaneadas el promedio no fuera 76,7, hay que corregirlo en documento y presentación.

### Diapositiva 25 · Evidencia de campo
- Fotos sin rostros (los comerciantes no autorizaron aparecer), participantes por código P1–P6, extracto de la base de producción con las marcas de tiempo (hora de Bolivia) que acreditan las cuentas del 15-nov-2026.
- Aclaración: esas marcas son el instante en que el servidor guardó cada registro; **no son la duración de las tareas**, que viene de la hoja de observación.

## Sección 7 · Validación retrospectiva con tres negocios

### Diapositiva 26 · Portada de sección
Solo el título. Una frase de enlace: qué sigue y por qué viene ahora.

### Diapositiva 27 · Parámetros reales por negocio
| | Pachiplac | Keimy Scent | El Tornillo |
|---|---|---|---|
| Ciudad | Tarija | Santa Cruz | Santa Cruz |
| Plazo | 7–11 días | 1–6 días | 1–4 días |
| Proveedores | 8 distribuidores de Santa Cruz | 3 preventistas (lun, mié, jue) + 2 importadoras | Distribuidor de cemento/fierro, preventistas, importadora |
| Flete / pedido mínimo | Bs 2.000 por paquete; 2 paquetes por proveedor | Bs 800–1.500 por pedido | 1 paquete o Bs 800–1.000 |
| Costo fijo por pedido | Bs 300 | Bs 40–150 | Bs 40–150 |
| Tasa de mantener | 24 % | 22 % | 20 % |
- Mensaje: **mismo motor, tres realidades de compra**; de ahí sale el resultado.

### Diapositiva 28 · Cómo se hizo la validación retrospectiva
- Ventana de **455 días**: 90 de arranque (2-ago a 30-oct-2025) + **365 de comparación** (31-oct-2025 a 30-oct-2026).
- **Todas las ventas salen de los cuadernos** de cada negocio; no se generó ni completó ninguna venta. Estacionalidad y compras grandes son las que ya traían los registros.
- Líneas de demanda: 4.488 (Pachiplac), 9.625 (Keimy Scent), 8.792 (El Tornillo).
- Mismas ventas, dos políticas. Solo la del motor es contrafactual (la evolución del inventario se reconstruye aplicando cada política a esa demanda).
- Autorizaciones firmadas el 17-nov-2026; “El Tornillo” es seudónimo y no autorizó revelar identidad ni ventas.
- Si preguntan por el levantamiento (Pachiplac desde ~mayo de 2026; Keimy Scent y El Tornillo desde fines de septiembre de 2026): el **inicio del levantamiento** es cuándo se empezó a digitalizar; el período cubierto viene de los cuadernos, que abarcan desde agosto de 2025.

### Diapositiva 29 · Resultados
| Negocio | Costo empírico | Costo motor | Ahorro | % | Servicio |
|---|---|---|---|---|---|
| Keimy Scent | 57.523 | 48.456 | **+9.066** | 15,76 % | 98,81 → 99,53 % |
| El Tornillo | 68.288 | 62.455 | **+5.833** | 8,54 % | 99,47 → 99,64 % |
| Pachiplac | 326.974 | 332.576 | **−5.602** | −1,71 % | 97,43 → 99,73 % |
- Costo = emisión + mantener + margen perdido + merma. En los dos que ahorran, el servicio **mejora** a la vez.

### Diapositiva 30 · Desglose (Δ = empírico − motor, Bs)
| | Emisión | Mantener | Margen perdido | Merma | Total |
|---|---|---|---|---|---|
| Keimy Scent | +40 | −1.258 | **+10.073** | +212 | +9.066 |
| El Tornillo | +990 | **+4.601** | −297 | +539 | +5.833 |
| Pachiplac | −4.800 | **−25.592** | **+28.830** | −4.040 | −5.602 |
- Keimy gana evitando ventas perdidas; El Tornillo gana en costo de mantener (libera capital); Pachiplac **recupera ventas pero paga más por guardar**.

### Diapositiva 31 · Por qué unos sí y otro no
- **Keimy Scent:** tres preventistas de visita semanal; la revisión periódica protege los días hasta la próxima visita, justo donde el comerciante reactivo se queda sin stock. Margen perdido: Bs 16.912 → 6.839. Mantiene Bs 5.720 más de capital.
- **El Tornillo:** el comerciante compra “para el mes” por precio de volumen y concentra en un distribuidor de pedido caro; el motor reparte pedidos entre proveedores de menor costo fijo y **libera Bs 23.004** de capital (aunque emite 13 pedidos más).
- **Pachiplac:** producto caro (melamina), plazo 7–11 días, tasa de mantener 24 %, flete de Bs 2.000 por paquete. El motor sube el servicio y baja el margen perdido de Bs 32.540 a Bs 3.710, pero **inmoviliza Bs 106.635 más**. Con Z = 2,33 para clase A, protege más de lo que justifica su costo.
- Frase de cierre: **el beneficio depende de cómo compra el negocio**, no solo de las fórmulas.

### Diapositiva 32 · Robustez (9 reglas del comerciante)
- Se repitió con el comerciante pidiendo a 7, 10 o 14 días de venta y reponiendo para 21, 30 o 45.
- **El Tornillo ahorra en 9 de 9** (Bs 5.833 a 20.489). **Keimy Scent en 8 de 9** (de −1.626 a +13.750; la excepción es quien pide con 7 días y repone para 21). **Pachiplac cuesta más en las 9** (de −1.359 a −29.410).
- Conclusión: el **signo** del resultado depende poco del supuesto sobre el comerciante, y por eso la explicación por condiciones de compra es sólida.

## Sección 8 · Sostenibilidad económica

### Diapositiva 33 · Portada de sección
Solo el título. Una frase de enlace: qué sigue y por qué viene ahora.

### Diapositiva 34 · Sostenibilidad
- Cuota **Bs 35/mes = Bs 420/año**. Ahorro medio con los dos negocios que ahorran: **Bs 7.449,50** → cuota = **5,6 %**. Con los tres negocios: **Bs 3.099** → **13,6 %**. Se muestran ambos promedios para no maquillar.
- Relación beneficio-costo: 21,6 a 1 (Keimy) y 13,9 a 1 (El Tornillo).
- Ingreso neto por empresa: **Bs 29,40/mes** (descontado 16 % de carga impositiva referencial: 13 % IVA + 3 % IT). Una empresa cubre el costo de operación; **9** en el escenario conservador.
- Nivel gratuito: hasta 15 SKU y 1 usuario. Costo total del primer año (escenario real): Bs 4.349,69.
- Escala: el primer umbral es el de Neon (100–250 empresas el primer año); después se factura por uso real sin rediseñar.
- **Condición:** vale para negocios que compran a proveedores locales, no para cualquier MyPE. Con n = 3 el promedio es descriptivo, no inferencial.

## Sección 9 · Cumplimiento, límites y conclusiones

### Diapositiva 35 · Portada de sección
Solo el título. Una frase de enlace: qué sigue y por qué viene ahora.

### Diapositiva 36 · Cumplimiento de objetivos
Ver la sección 2 de este documento (con argumento completo). Resumen: **seis cumplidos, uno a medias, ninguno sin cumplir**.

### Diapositiva 37 · Limitaciones
n = 6 · n = 3 · ahorro contrafactual · alcance (compra-reventa) · producción en Railway · seguridad pendiente (refresh token con rotación, límite de intentos, recuperación de contraseña).

### Diapositiva 38 · Conclusiones
- Respuesta al problema: **artefacto funcional** (ingiere, calcula, alerta) cuya aportación es de **ingeniería y adopción**.
- Tres adjetivos: **usable, heterogéneo, acotado**.
- Trabajo futuro: nivel de servicio derivado de margen y costo de mantener; más negocios y 2+ años con el motor operando; despliegue en AWS; consolidación de pedidos por proveedor.

### Diapositiva 39 · ¿Qué negocios se pueden medir y a quiénes les sirve?
- **Se pueden medir hoy:** comercio de compra-reventa, demanda independiente, productos no perecederos, con ventas registradas por producto (60 días de historial y 20 con venta para activar el motor) y con plazo de entrega y costo por pedido declarados.
- **Se benefician (evidencia de dos negocios):** compran a preventistas y distribuidores locales con plazos de 1 a 6 días; pueden pedir solo el día de visita y el motor revisa en ese calendario; compran “para el mes” y el motor libera capital (Keimy Scent +15,8 %, El Tornillo +8,5 %).
- **No se benefician (evidencia de un negocio):** producto caro con entrega de 7 a 11 días, flete alto y pedido mínimo por camión; el stock de seguridad crece con el plazo y se paga en capital inmovilizado (Pachiplac −1,7 %).
- Fuera de alcance: perecederos, manufactura y negocios sin registro de ventas. Con tres negocios son **patrones observados, no reglas generales**.

### Diapositiva 40 · El dilema del buen vendedor
- Reflexión de un comerciante con formación profesional en marketing: “los buenos vendedores necesitan un software como este, pero son justamente los buenos vendedores los que no tienen tiempo de anotar sus ventas”.
- Lectura: quien más decisiones de reposición debe acertar es quien menos tiempo tiene para registrar. La adopción depende del **costo de anotar**.
- Respuesta del diseño: registrar una venta toma 19,3 s y fotografiar el cuaderno 13,0 s (prueba de usabilidad); la foto aprovecha el cuaderno que ya llevan; hay carga por archivo.
- Reconoce el límite: el sistema no elimina el costo de anotar, lo reduce; sin registro constante, el motor se queda en Min/Max manual.

### Diapositiva 41 · Anexos y cierre
Anexos: 1 código del motor · 2 capturas PWA · 3 CI/CD y Railway · 4 encuesta · 5 fotos de campo · 6 SUS y extracto Neon · 7 datos y autorizaciones.

---

## 2. Cumplimiento de objetivos: estado y cómo defenderlo

| # | Objetivo específico | Indicador del documento | Resultado | Estado |
|---|---|---|---|---|
| 1 | Módulo transaccional de ingesta | Historias de prioridad alta cumplen criterios; toda extracción pasa por validación humana | Ventas, ingresos, ajustes y mermas en un mismo historial, notas atómicas con idempotencia, foto y CSV; HITL por construcción del flujo | **Cumplido** |
| 2 | Motor ABC, EOQ, ROP y P/Q | Reproduce el 100 % de los valores de referencia en prueba unitaria | 7 suites y 47 casos con tolerancia ±0,01; funciones puras | **Cumplido** |
| 3 | Interfaz PWA móvil | Instalable (manifiesto + service worker); registrar una venta y ver ABC desde el navegador móvil | PWA instalable, mobile-first, con registro fuera de línea | **Cumplido** |
| 4 | Arquitectura multiempresa | Ninguna consulta de una empresa devuelve registros de otra | RLS en modo FORCE; prueba de aislamiento verde | **Cumplido** |
| 5 | Despliegue ágil serverless | Flujo CI/CD sin intervención manual sobre la infraestructura serverless, dentro del presupuesto | Pipeline definido (verifica, migra, se autentica de forma federada y publica); **no se cumplió en AWS** (sin CloudFront); producción en Railway desde el 5-nov-2026 | **A medias** |
| 6 | Usabilidad con usuarios | 5–8 usuarios, SUS ≥ 68, éxito ≥ 80 % | n = 6, SUS 76,7, éxito 87,5 % (con dos participantes bajo 68) | **Cumplido** |
| 7 | Diferencia empírico vs. motor | Intervalos de confianza y sensibilidad; retrospectivo sobre los tres negocios | Simulación con IC y sensibilidad; ahorro +15,8 %, +8,5 % y −1,7 % con sensibilidad a 9 reglas | **Cumplido** (como estimación exploratoria bajo supuestos, no como demostración del beneficio) |

**Cómo decirlo:** “Cumplí seis de siete objetivos. El quinto lo cumplí parcialmente: el pipeline y la arquitectura serverless están definidos y probados, pero el despliegue sin intervención en AWS no se logró porque la cuenta no habilitó CloudFront; el sistema está en producción en Railway.”

---

## 3. Preguntas probables y respuestas

### Sobre el problema y la solución
**1. ¿Cuál es el problema que resuelve?** Las MyPEs comerciales deciden cuánto y cuándo pedir sin sustento cuantitativo. No falta teoría: falta un medio gratuito, móvil y sin curva de aprendizaje que aplique los modelos sobre el registro que el comerciante ya genera.

**2. ¿Qué aporta frente a Setyadi et al. (2024)?** Ellos implementan EOQ, stock de seguridad y ROP en un sistema para una tienda. Este proyecto parte de los mismos modelos y añade ABC y sistemas P/Q, arranque en frío para productos sin historial, multiempresa, PWA instalable con registro fuera de línea, ingesta por foto del cuaderno con validación humana, calendario del proveedor, prueba con seis comerciantes y validación con tres negocios, uno desfavorable.

**3. ¿Y las apps que ya existen?** Se compararon nueve (Odoo, Lokad, Zoho, inFlow, Loyverse, Treinta/Yimi, BoxHero/Sortly, OpenBoxes, ERPNext). Las gratuitas y móviles solo alertan por umbral fijo; las que calculan algo parecido son de pago y no están pensadas para Bolivia; las de código abierto exigen autoalojarse y dejan el umbral en manos del usuario. Ninguna reúne gratuidad, acceso móvil, cálculo automático y enfoque boliviano. La comparación es sobre documentación pública; **no las probé con comerciantes**, así que no afirmo que mi propuesta se use mejor, solo que cubre un vacío funcional.

**4. ¿Por qué EOQ/ROP y no pronóstico con machine learning?** Porque el criterio decisivo es el **requisito de datos de arranque**: los métodos predictivos necesitan series largas para identificar tendencia y estacionalidad, y la MyPE típica no las tiene. EOQ y ROP solo requieren media y variabilidad de la demanda, que se estiman con pocas semanas de datos. Además son explicables, algo que el comerciante entiende.

**5. ¿La IA toma decisiones?** No. La IA solo extrae datos de una foto o redacta una explicación. Los cálculos son determinísticos y toda extracción la confirma una persona (HITL). El sistema ni siquiera crea órdenes de compra.

**6. ¿Qué datos se envían al proveedor de IA?** Solo la imagen o el texto estrictamente necesarios para la extracción, nunca la base transaccional completa; la decisión final queda en el usuario.

**7. ¿Qué es el arranque en frío?** Un producto nuevo no tiene historial para estimar demanda. Con menos de 30 días de historial opera Min/Max manual; de 30 a 60 días acumula métricas; el motor cuantitativo se activa con 60 días de historial y al menos 20 días con venta, el sistema usa una política Min/Max manual en lugar de emitir recomendaciones sin base estadística.

**8. ¿Qué pasa con demanda estacional o con tendencia?** Es una limitación del enfoque: EOQ y ROP asumen demanda estable; el motor estima con una ventana móvil de 90 días, que absorbe cambios graduales pero no modela estacionalidad. Quedó fuera de alcance.

**9. ¿Y los productos perecederos o la manufactura?** Fuera del alcance validado. Con vida útil finita el EOQ clásico puede recomendar un lote que genera merma (ejemplo: un producto que tarda 23 días en agotar su lote óptimo y vence a los 15), y la rotación por vencimiento exigiría modelar lotes con fecha. La manufactura requeriría lista de materiales y plan de producción.

### Sobre la validación retrospectiva
**10. ¿Los datos son reales o sintéticos?** Las ventas de la validación retrospectiva son **reales**, anotadas a mano en los cuadernos de los tres negocios; no generé ni completé ninguna. La simulación sintética (15 productos) es solo la prueba de concepto y se declara como exploratoria.

**11. ¿Por qué una ventana de 455 días?** 90 días de arranque para que el motor estime demanda y variabilidad, más 365 días de comparación para cubrir un ciclo anual completo.

**12. ¿Qué significa “contrafactual”?** Que la política del motor no se aplicó en la vida real: se reconstruye qué habría pasado si el negocio hubiera seguido sus recomendaciones sobre la misma demanda. La política empírica también se simula con una regla de comerciante reactivo, y se probó con nueve reglas distintas para ver si el signo cambiaba.

**13. ¿Cómo sabe que su “comerciante empírico” representa al real?** No lo sé; por eso lo modelé con nueve combinaciones (pide con 7, 10 o 14 días de venta, repone para 21, 30 o 45). El signo del resultado se mantiene: El Tornillo ahorra en 9 de 9, Keimy en 8 de 9, Pachiplac cuesta más en las 9.

**14. ¿Por qué pierde en Pachiplac? ¿No invalida el proyecto?** No lo invalida: lo acota. Pachiplac vende producto caro con plazo de 7 a 11 días y flete de Bs 2.000 por paquete. El motor sube el servicio de 97,43 % a 99,73 % y reduce el margen perdido de Bs 32.540 a Bs 3.710, pero inmoviliza Bs 106.635 más; con el nivel de servicio por clase A (99 %), protege más de lo que justifica su costo. Lo declaro como límite y propongo derivar el nivel de servicio del margen y del costo de mantener (modelo con venta perdida; Silver et al., 1998).

**15. Tres negocios, ¿es suficiente?** No para generalizar ni para inferencia estadística. El promedio es descriptivo. Lo que sí muestran es un patrón explicable por las condiciones de compra, con un contraste real: dos casos favorables y uno desfavorable.

**16. ¿Por qué El Tornillo no se muestra?** No autorizó revelar su identidad ni sus ventas; el nombre es seudónimo. Se publican datos agregados. (⚠ Decide antes de la defensa qué se publica en el repositorio y si el tag `validacion-retrospectiva-v1` ya está subido.)

**17. ¿Las autorizaciones se firmaron tarde?** Se firmaron el 17-nov-2026, al cierre del estudio, porque no se habían previsto al iniciar la recolección; se solicitaron al advertir que cada negocio debía acreditar su consentimiento para evitar exposición legal. Está declarado en el documento.

**18. ¿Pueden reproducir el análisis?** Con el script y los datos del Anexo 7. ⚠ Verifica que el repositorio/tag esté publicado; para El Tornillo el script corre sobre datos no públicos.

### Sobre la cuota y la sostenibilidad
**19. ¿Por qué Bs 35 al mes?** Es una cuota de referencia: ~USD 3, que equivale al 5,6 % del ahorro anual medio de los dos negocios que ahorran y al 13,6 % si se incluye a Pachiplac. Se contrastó con otras cuotas (25, 50 y 70) en la tabla de sensibilidad.

**20. Si se incluye Pachiplac, ¿se sostiene?** La cuota sigue siendo una fracción del ahorro medio (13,6 %), pero en Pachiplac específicamente no se compensa. Por eso digo que la cuota se sostiene en negocios que compran a proveedores locales, no en cualquier MyPE.

**21. ¿Cuántas empresas necesita para ser sostenible?** Una empresa de pago cubre el costo operativo en la capa gratuita; 9 en el escenario conservador. Ingreso neto de Bs 29,40 por empresa al mes tras el 16 % de carga impositiva referencial. No pretendo recuperar la valoración académica del escenario formal con las cuotas.

**22. ¿Y si crece?** El primer umbral es el de Neon (100 a 250 empresas el primer año); después el costo se factura por uso real, centavos por empresa, sin cambiar la arquitectura.

### Sobre usabilidad
**23. ¿Seis usuarios bastan?** Cumple el rango de 5 a 8 que fijó el objetivo para pruebas de usabilidad, pero la muestra es por conveniencia, de rubros afines (celulares, telas, electrodomésticos), una sola jornada y zona. Describe a estos participantes; no permite inferencia estadística.

**24. ¿Qué significa un SUS de 76,7?** Supera la referencia de 68 (Brooke, 1996; Bangor et al., 2008). Pero dos de seis (P3 y P5) quedan por debajo, y son los que necesitaron ayuda y tardaron más.

**25. ¿Los tiempos son muy parejos, no parecen reales?** Son los del observador con cronómetro; la dispersión es baja (de 1,4 a 5,0 s) porque las tareas son cortas y estructuradas. Las marcas del servidor (extracto de Neon) no se usan como duración, solo acreditan las cuentas creadas ese día. ⚠ Verifica contra las hojas de observación escaneadas antes de afirmar más.

**26. ¿Por qué no evaluó si entienden las alertas?** La prueba midió el registro de datos y la ingesta por foto. La comprensión de las recomendaciones queda como validación pendiente y como trabajo futuro; es la limitación más importante de la prueba.

**27. ¿Cómo manejó el consentimiento de los participantes?** Se identificaron por código P1–P6 y no se fotografiaron rostros. ⚠ Revisa la sección 7.3.1 para decir exactamente cómo se obtuvo (firmado o verbal).

### Sobre arquitectura y calidad
**28. ¿Por qué Railway y no AWS?** La cuenta de AWS no habilitó CloudFront. Se mantuvo la base en Neon y la capa de IA; el cambio es de plataforma de alojamiento. El pipeline para AWS está definido; es el paso siguiente.

**29. ¿Cómo se garantiza el aislamiento entre empresas?** `empresaId` viene del token (JWT), nunca del cliente; la base aplica Row-Level Security en modo FORCE y toda consulta filtra por empresa. Hay prueba de aislamiento que confirma que una empresa no accede a registros de otra.

**30. ¿Cómo se verificó el sistema?** 336 casos automatizados sin fallos (backend 230, frontend 106), incluyendo integración contra la base real, y un oráculo contra el que el motor coincide dentro de ±0,01 en el 100 % de los casos.

**31. ¿Qué seguridad falta?** Revocación de sesiones con refresh token y rotación, límite de intentos de inicio de sesión y recuperación de contraseña.

**32. ¿Qué pasa si el comerciante no registra a diario?** El motor hereda la calidad de los datos: sin historial suficiente se queda en Min/Max manual, y el registro irregular degrada la estimación de demanda. Por eso se recomienda registrar con regularidad y cargar parámetros logísticos reales.

**33. ¿Qué haría distinto / qué sigue?** Derivar el nivel de servicio del margen y el costo de mantener; validar con más negocios y 2+ años con el motor operando; medir la comprensión de alertas; desplegar en AWS; implementar las cinco mejoras de usabilidad.

---

## 4. Hoja de cifras (para tener a mano)

- Encuesta: n = 50 (30 Tarija, 20 Santa Cruz) · 54 % cuaderno · 28 % hoja de cálculo · 10 % software · 58 % celular · 80 % acepta foto · 68 % dinero estancado · 74 % explicación · 54 % impacto alto del quiebre.
- Cierres: 14.700+ empresas (2020–2023), 36 % comercio minorista.
- ABC: umbrales 80 / 95 %; catálogo PoC: A 77,64 %, B 15,49 %, C 6,87 %. Z: 2,33 / 1,65 / 1,28.
- EOQ fierro: D 6.000, S 150, H 13 → 372; total Bs 4.837.
- Pruebas: 336 (230 + 106), 62 archivos, 0 fallos. Motor: 7 suites, 47 casos, ±0,01.
- Usabilidad: SUS 76,7 (s 9,6; 65,0–87,5) · éxito 87,5 % (21/24) · 87,5 s total · T1 26,7 · T2 28,5 · T3 19,3 · T4 13,0.
- Ventana: 455 días (90 + 365) · líneas 4.488 / 9.625 / 8.792.
- Ahorro: Keimy +9.066 (15,76 %) · Tornillo +5.833 (8,54 %) · Pachiplac −5.602 (−1,71 %).
- Servicio: 98,81→99,53 · 99,47→99,64 · 97,43→99,73.
- Capital (Δ): Pachiplac −106.635 · Keimy −5.720 · Tornillo +23.004.
- Sensibilidad (9 reglas): Tornillo 5.833–20.489 (9/9) · Keimy −1.626–13.750 (8/9) · Pachiplac −29.410–−1.359 (0/9).
- Cuota: Bs 35 (420/año) · neto Bs 29,40/mes · 5,6 % (dos casos, Bs 7.449,50) · 13,6 % (tres, Bs 3.099) · 21,6:1 y 13,9:1 · 9 empresas conservador · costo año 1 Bs 4.349,69.
- Despliegue: Railway desde el 5-nov-2026.

---

## 5. Qué NO decir (o decir con cuidado)

- No digas que “demuestra el ahorro”: **estima** un ahorro contrafactual bajo supuestos.
- No generalices a “las MyPEs bolivianas”: n = 6 y n = 3, por conveniencia.
- No digas que el despliegue serverless está cumplido: está **a medias** (Railway).
- No digas que se evaluó la comprensión de las alertas: **no se evaluó**.
- No afirmes que la propuesta es “mejor” que las apps comparadas: solo que cubre un vacío funcional.
- No digas que la IA calcula: solo extrae y explica.

## 6. Verifica antes del día de la defensa

1. ⚠ SUS 76,7 contra los cuestionarios escaneados (y que el PDF diga lo mismo en todas las menciones).
2. ⚠ Tabla 31 del PDF: que muestre los dos promedios (7.449,50 y 3.099) y la frase de proveedores locales.
3. ⚠ Repositorio y tag `validacion-retrospectiva-v1` publicados (el push lo haces tú); qué se publica de El Tornillo.
4. ⚠ Párrafo de consentimiento en §7.3.1 (cómo se obtuvo) y definición de inicio/fin de T1–T4.
5. ⚠ Reporte del detector de IA (< 20 %) y reescritura personal del capítulo 7.
6. ⚠ Abre la presentación con el mismo navegador y proyector que usarás; prueba `F` (pantalla completa) y que las imágenes de `docs/img/` carguen. Puedes exportar a PDF con `P` como respaldo.
