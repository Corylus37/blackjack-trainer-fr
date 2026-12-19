# Borrador de condiciones de uso — traducción de trabajo al español

> **Borrador interno — no está listo para publicarse.** El texto francés de `docs/LEGAL_DRAFTS.md` es la versión maestra de trabajo. Esta traducción no ha sido revisada de forma independiente por un profesional jurídico nativo y no constituye asesoramiento legal. Completa todos los campos entre corchetes y verifica las normas aplicables antes de publicarla.

## Objeto del servicio

Blackjack Trainer es una herramienta educativa diseñada para ilustrar las reglas del blackjack, las decisiones estratégicas y el conteo Hi-Lo mediante una simulación.

## Créditos ficticios y ausencia de juego con dinero real

Todas las apuestas y los saldos que muestra el servicio son ficticios y se utilizan únicamente para la simulación. El servicio no permite apostar, depositar, retirar ni ganar dinero real, ni obtener premios con valor monetario.

El servicio no es un casino, un operador de juegos de azar, un asesor de inversiones ni un asesor de apuestas.

## Limitaciones educativas

Las tablas de estrategia y los resultados dependen del perfil de reglas seleccionado. Los cálculos exactos de las divisiones solo están disponibles para configuraciones expresamente compatibles: ENHC S17 y perfiles estadounidenses con carta oculta y peek S17/H17. Estos motores tienen en cuenta el mazo finito, las apuestas de todas las manos y una resolución común del crupier. En los perfiles con carta oculta, la carta del crupier permanece como variable latente y su distribución de probabilidad se actualiza después de cada robo. Los perfiles estadounidenses distinguen los 13 rangos para respetar las reglas de división por rango exacto.

Un 21 conseguido después de dividir se liquida como una victoria ordinaria a 1:1, no como un blackjack natural.

Los cálculos están limitados a 250.000 estados. Si se alcanza este límite o una regla no es compatible, no se muestra ningún valor esperado (EV) parcial; el servicio vuelve a la tabla de estrategia de referencia. El seguro se evalúa por separado. En los perfiles con carta oculta, el EV de la división está condicionado a un peek satisfactorio (el crupier no tiene blackjack natural) y no debe sumarse de forma ingenua al EV del seguro calculado antes del peek.

Los cálculos disponibles no garantizan ningún resultado ni predicen el resultado de una partida real. No constituyen una promesa de ganancias, una recomendación para apostar dinero real ni una certificación de casino. No son una estrategia universal: su validez depende de las reglas seleccionadas y del alcance de cálculo expresamente compatible. No se afirma que exista una auditoría independiente ni una certificación de estrategia.

El usuario debe comprobar las reglas reales de cualquier mesa y la legislación aplicable en su país. Las reglas pueden variar según el establecimiento, las condiciones de la mesa y la jurisdicción.

## Uso aceptable

El usuario se compromete a no utilizar indebidamente el servicio para facilitar actividades ilegales, eludir las reglas de un operador o presentar los créditos ficticios como dinero real. No se puede afirmar que la aplicación esté certificada, aprobada o afiliada a un casino sin autorización escrita.

## Disponibilidad y propiedad intelectual

El servicio se ofrece tal como está disponible, sin perjuicio de las garantías que no puedan excluirse conforme a la legislación aplicable. Pueden producirse interrupciones, errores o modificaciones.

Titular de los derechos, licencia del software, reutilización de contenidos y atribuciones: **[comprobar el archivo LICENSE y los derechos sobre gráficos, fuentes y dependencias, y completar esta sección]**.

## Contacto, ley aplicable y resolución de litigios

Contacto del editor: **[datos de contacto pendientes]**.

Ley aplicable, tribunales competentes y posibles procedimientos de mediación o resolución de litigios: **[determinar en función de la situación jurídica del editor, el público destinatario y las normas imperativas aplicables]**.
