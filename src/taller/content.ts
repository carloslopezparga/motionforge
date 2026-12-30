import type { Lang, MachineId } from "./types";

/**
 * The words of the workshop. Every figure is in the README or in the data of
 * its repository; what is still a plan is told as a plan.
 */

type PartText = { titulo: string; texto: string };
type Extras = Record<MachineId, { a: string; texto: string }[]>;

export type MachineText = {
  /** One line for the index. */
  resumen: string;
  /** What the project is, in two or three sentences. */
  entrada: string;
  /** What the picture shows, for whoever cannot see it. */
  alt: string;
  /** How to read the machine: illustration, model or diagram. */
  aviso: string;
  parts: Record<string, PartText>;
};

export const TEXT: Record<Lang, Record<MachineId, MachineText>> = {
  es: {
    racks: {
      resumen: "Un agente de IA que escribe y mejora código de control que se puede leer.",
      entrada:
        "Un agente de IA que propone controladores en Python, los prueba en un simulador y parte de los mejores para escribir los siguientes. Primera misión: enfriar centros de datos. Es el Trabajo de Fin de Grado.",
      alt: "Una pequeña sala de servidores: bolas cian de aire frío entran por el suelo en los armarios y salen naranjas hacia los ventiladores de la refrigeración; delante, una página de código.",
      aviso:
        "La máquina ilustra la idea, no es una simulación. La de verdad está debajo: el ganador de la primera tanda del motor, línea a línea.",
      parts: {
        codigo: {
          titulo: "El controlador",
          texto:
            "Lo que sale es un programa corto de Python, no una caja negra: un ingeniero puede leerlo, auditarlo y desplegarlo. Un modelo de lenguaje escribe cada variante a partir de las mejores hasta el momento.",
        },
        sala: {
          titulo: "El simulador",
          texto:
            "Cada candidato gobierna en EnergyPlus el centro de datos de Sinergym, con un año del clima de cada ciudad. Nada se prueba en una máquina real.",
        },
        aire: {
          titulo: "Lo que cuesta enfriar",
          texto:
            "Entra frío (cian) y sale calor (naranja). Moverlo se lleva del 7 al 30 % de la energía de un centro de datos según la IEA, y hasta el 55 % según el IIR.",
        },
        unidad: {
          titulo: "Lo que se controla",
          texto:
            "Hoy suele ir con reglas fijas. El aprendizaje por refuerzo ahorra mucho en simulación, pero deja una red que nadie sabe leer. CoolEvolve busca lo mismo en código que se lee. En su primera tanda, el mejor programa ahorra un 32,8 % de la electricidad de frío, en simulación.",
        },
        nota: {
          titulo: "La nota",
          texto:
            "La electricidad que deja de pagar todo el edificio, servidores incluidos. El calor es un límite: quien se lo salta queda fuera. Y el examen es en climas y cargas que no ha visto, porque el agente explota todo lo que se mide.",
        },
      },
    },
    sorter: {
      resumen: "Lee ofertas públicas, las puntúa contra tu perfil y prepara la candidatura.",
      entrada:
        "Lee los tablones públicos de empleo, puntúa cada oferta contra tu perfil y redacta la candidatura de las mejores. Tú decides y tú la envías.",
      alt: "Las ofertas salen de un mueble con tres cajones, recorren un raíl a través de un anillo que las lee, y solo la que encaja llega a la bandeja; las demás caen en una caja naranja.",
      aviso:
        "En la demostración del repositorio, con empresas y candidato inventados, once ofertas reciben notas de 91 a 15 y se preparan las cinco mejores.",
      parts: {
        tablones: {
          titulo: "Tres tablones públicos",
          texto:
            "Greenhouse, Lever y Ashby, por sus API públicas y documentadas. Nada de rastrear webs ni de automatizar LinkedIn.",
        },
        anillo: {
          titulo: "La nota, de 0 a 100",
          texto:
            "Reglas con peso y topes duros que salen de tu profile.yaml: puesto, sector, sitio, fechas, idiomas y habilidades.",
        },
        porque: {
          titulo: "Y el porqué",
          texto:
            "Cada nota va con una línea que la explica: «prácticas ✓ · fintech ✓ · junio de 2027 encaja · SQL, Excel». Si no estás de acuerdo, cambias el perfil.",
        },
        descartes: {
          titulo: "Las que no encajan",
          texto:
            "No se pierden: quedan apuntadas en SQLite con su nota y su historial, y no gastan tu tiempo.",
        },
        borradores: {
          titulo: "Borradores, nada más",
          texto:
            "CV en PDF, carta y nota de LinkedIn, solo con datos que tú has escrito. No envía nada: ni formularios, ni correos, ni mensajes. El último paso es tuyo.",
        },
      },
    },
    slices: {
      resumen: "El modelo ajustado, hecho escultura: una lámina por cada minuto que falta.",
      entrada:
        "Calcula la probabilidad de que un mercado de 5 o 15 minutos de Polymarket cierre arriba o abajo, con volatilidad HAR y una t de Student. Solo simula: no mueve dinero real.",
      alt: "Doce láminas translúcidas en fila, cada una con forma de campana: altas y estrechas a 3 minutos, bajas y anchas a 14, partidas en una mitad cian y otra naranja; unas bolas ruedan por encima.",
      aviso:
        "Aquí la forma es el dato: cada lámina se dibuja con los parámetros de models/model.json, el ajuste de noviembre de 2026.",
      parts: {
        ahora: {
          titulo: "Ahora",
          texto:
            "El precio de este instante. Sale de Binance, menos lo que se separa del precio de Chainlink con el que liquida Polymarket: unos dólares que, sin descontarlos, romperían la cuenta.",
        },
        laminas: {
          titulo: "Una lámina por minuto",
          texto:
            "Doce, de 3 a 14 minutos antes del cierre. Todas encierran la misma área: cuanto más falta, más baja y ancha, porque el precio puede irse más lejos.",
        },
        colas: {
          titulo: "Colas gordas",
          texto:
            "El índice de cola va de 3,84 a 4,23: los sustos son mucho más frecuentes que en una campana normal. Con una normal se pierde la mitad de la mejora.",
        },
        precio: {
          titulo: "El precio a batir",
          texto:
            "El raíl parte cada lámina en dos: arriba (cian) y abajo (naranja). El trozo de cada color es la probabilidad que el modelo compara con el mercado.",
        },
        caminos: {
          titulo: "¿Y gana dinero?",
          texto:
            "No. Las probabilidades son buenas: un 6,1 % mejores que las del modelo ingenuo en 813.414 decisiones a 15 minutos. Pero con las reglas congeladas, en 7 días nuevos la ventaja del estudio desapareció: del +10,2 % a cero.",
        },
      },
    },
    forge: {
      resumen: "Una escena, una sola línea de tiempo, y salen la web y el vídeo.",
      entrada:
        "La plantilla con la que está hecha esta web. Cada escena 3D se anima una sola vez y de ahí salen la página y el vídeo, fotograma a fotograma iguales.",
      alt: "Un núcleo naranja gira dentro de dos anillos; una ventana de navegador y un teléfono enseñan el mismo objeto en el mismo instante, movidos por un único cabezal sobre una línea de tiempo.",
      aviso: "Para el tiempo o arrástralo: la web y el teléfono siguen siempre al mismo cabezal.",
      parts: {
        escena: {
          titulo: "La escena no se mueve",
          texto:
            "Es un componente de React Three Fiber que dibuja su pose final y nada más. Así se puede pintar cualquier instante, en cualquier orden.",
        },
        linea: {
          titulo: "Una línea de tiempo",
          texto:
            "Todo el movimiento vive en una función que rellena una timeline de GSAP. La web la reproduce; el vídeo le pide el instante exacto de cada fotograma.",
        },
        marcas: {
          titulo: "Las marcas",
          texto:
            "«forma», «título», «cierre»: los golpes tienen nombre, no segundos. En un reel los coloca la voz, en la palabra que toca.",
        },
        web: {
          titulo: "Salida 1: la web",
          texto:
            "Next.js, en directo o atada al desplazamiento. Si el equipo no llega, baja la calidad sola antes que dar tirones.",
        },
        reel: {
          titulo: "Salida 2: el vídeo",
          texto:
            "Remotion la saca a 2160 × 3840 y la entrega a 1080 × 1920, con la voz, los subtítulos y las zonas seguras de Instagram.",
        },
      },
    },
    kiln: {
      resumen: "Una planta que convierte huesos de aceituna en el ánodo de una batería de sodio.",
      entrada:
        "Proyecto en equipo de la ETSII-UPM: la ingeniería básica de una planta en Jaén que convierte hueso de aceituna en hard carbon para baterías de ion-sodio, con su web.",
      alt: "Huesos de aceituna suben por una cinta a un horno rotatorio con bandas al rojo, el carbón negro cae en una bandeja y al lado se carga una batería en cian.",
      aviso:
        "Las cifras son las del caso realista de la memoria final, con una precisión de ±30 %. La máquina resume en un horno lo que en la planta son siete etapas.",
      parts: {
        hueso: {
          titulo: "Hueso de aceituna",
          texto:
            "24.157 toneladas al año, por cinta desde la extractora de El Tejar y en camión desde otros cinco municipios de Jaén. Se limpia y se seca con calor que sobra del proceso.",
        },
        horno: {
          titulo: "El calor",
          texto:
            "En la planta son dos pasos: pirólisis a 550 °C en dos tambores como este y carbonización a 1.300 °C en tres hornos eléctricos. Los gases se queman para calentar el resto.",
        },
        carbon: {
          titulo: "Hard carbon",
          texto:
            "4.071 toneladas al año: de cada 100 kg de hueso que llegan salen unos 17. Los finos que no sirven se activan con vapor y se venden como carbón activo.",
        },
        bateria: {
          titulo: "Para qué sirve",
          texto:
            "Es el ánodo de las baterías de ion-sodio. El sodio se aloja entre láminas de carbono desordenadas, separadas unos 0,38 nanómetros, y en poros cerrados.",
        },
        cuentas: {
          titulo: "Las cuentas",
          texto:
            "A 8 €/kg: valor actual neto de +30,4 M€ y rentabilidad del 13,6 %. El precio mínimo para no perder es de 6,30 €/kg. En la web hay un simulador para mover cada hipótesis.",
        },
      },
    },
    sheets: {
      resumen: "Nueve herramientas para el trabajo que se hacía a mano, contadas sin datos de la empresa.",
      entrada:
        "Carlos es Tech Operations Intern en PropHero, una empresa de tecnología inmobiliaria. Se sienta con quien lleva un proceso, apunta lo que necesita y construye la herramienta. Van nueve, y tres están en producción.",
      alt: "Tres hojas de cálculo de pie; sus celdas naranjas vuelan de una en una a una pantalla y se vuelven cian, cada una en su fila. Una fila se queda en naranja hasta que un puntero la pulsa.",
      aviso:
        "El código es de la empresa y no se enseña. La máquina es un dibujo: no lleva ningún dato, y por eso todas las filas se llenan igual.",
      parts: {
        hojas: {
          titulo: "Una hoja por equipo",
          texto:
            "Casi todo empieza así: cada equipo con su hoja de cálculo y alguien que las junta a mano. Las herramientas leen esas hojas y no escriben en ellas, así que nadie cambia su forma de trabajar.",
        },
        informe: {
          titulo: "Informe semanal de proyectos",
          texto:
            "En producción. Antes se escribía a mano cada semana. Ahora avisa a quien falta por poner al día lo suyo, resume las notas con IA y sale solo cada lunes. Hasta el último momento, una persona puede corregirlo o pararlo.",
        },
        cola: {
          titulo: "Cola de reformas",
          texto:
            "En producción. Antes había que entrar en otra plataforma para saber qué estaba parado. Ahora una pantalla dice qué proyectos esperan para entrar en obra, desde cuándo, qué documentos les faltan y a quién le toca moverlos.",
        },
        lanzamientos: {
          titulo: "Preparación de lanzamientos",
          texto:
            "En producción. Antes, una hoja por equipo. Ahora, un solo sitio que cada mañana dice qué le falta a cada inmueble para salir a la venta y si va a llegar a su fecha. Cada cifra explica cómo se ha calculado.",
        },
        ingresos: {
          titulo: "Cuadro de ingresos",
          texto:
            "En validación. Antes, dos hojas, una al lado de la otra. Ahora las facturas se cruzan con Finanzas una a una, y cada diferencia le llega a quien puede resolverla. El aviso se cierra por sí solo en cuanto las dos coinciden.",
        },
        contrato: {
          titulo: "Ingresos según contrato",
          texto:
            "En validación. Antes había que abrir el contrato y rehacer la cuenta. Ahora cada condición es una regla que se aplica venta a venta, y se ve de cuál sale cada diferencia.",
        },
        captacion: {
          titulo: "Embudo de captación",
          texto:
            "En validación. Antes, una hoja que había que saber leer. Ahora se ven de un vistazo el embudo, el mapa y las dos últimas semanas, y qué contactos no tienen próximo paso.",
        },
        plazos: {
          titulo: "Plazos para el cliente",
          texto:
            "En validación. Antes, las fechas del documento para el cliente se ponían a mano. Ahora salen calculadas a partir de las de la obra, con su origen y un botón para copiarlas.",
        },
        direccion: {
          titulo: "Resumen para dirección",
          texto:
            "Listo, con el envío apagado. Unas reglas eligen lo importante, la IA lo redacta y cada cifra se comprueba contra la hoja. No sale hasta que lo aprueba quien lo firma.",
        },
        factura: {
          titulo: "De la hoja a la factura",
          texto:
            "Un prototipo, probado con un proyecto. Antes, para facturar, las cifras se copiaban a mano de una hoja a otra. Ahora la fila se rellena sola, y dos sumas hechas por caminos distintos dicen si está todo.",
        },
        persona: {
          titulo: "La fila naranja",
          texto:
            "Cuando dos fuentes no coinciden, la herramienta no elige: enseña la diferencia y prepara la pregunta para quien puede contestarla. La fila sigue en naranja hasta que una persona la resuelve.",
        },
      },
    },
  },
  en: {
    racks: {
      resumen: "An AI agent that writes and evolves control code you can read.",
      entrada:
        "An AI agent that proposes controllers in Python, tries them in a simulator and breeds the best ones. First mission: cooling data centres. It is a final-year project.",
      alt: "A small data hall: cyan beads of cold air run along the floor into the racks and come out orange, up to the fans of the cooling unit; in front, a page of code.",
      aviso:
        "The machine illustrates the idea; it is not a simulation. The real one is below: the winner of the engine's first run, line by line.",
      parts: {
        codigo: {
          titulo: "The controller",
          texto:
            "What comes out is a short Python program, not a black box: an engineer can read it, audit it and deploy it. A language model writes each variant from the best ones so far.",
        },
        sala: {
          titulo: "The simulator",
          texto:
            "Every candidate runs Sinergym's data centre in EnergyPlus, with a year of the weather of each city. Nothing is tried on a real machine.",
        },
        aire: {
          titulo: "What cooling costs",
          texto:
            "Cold goes in (cyan), heat comes out (orange). Moving it takes 7 to 30% of a data centre's energy according to the IEA, and up to 55% according to the IIR.",
        },
        unidad: {
          titulo: "What is controlled",
          texto:
            "Fixed rules usually run it. Reinforcement learning saves a lot in simulation, but leaves a network nobody can read. CoolEvolve is after the same in code that can be read. In its first run, the best program saves 32.8% of the cooling electricity, in simulation.",
        },
        nota: {
          titulo: "The score",
          texto:
            "The electricity that the whole site stops paying, servers included. Heat is a limit: whoever breaks it is out. And the exam is in climates and loads it has never seen, because the agent exploits whatever is measured.",
        },
      },
    },
    sorter: {
      resumen: "Reads public job boards, scores every posting against your profile and drafts the application.",
      entrada:
        "Reads public job boards, scores every posting against your profile and drafts the application for the best ones. You decide, and you send it.",
      alt: "Postings leave a cabinet with three drawers, ride a rail through a scanning ring, and only the good match reaches the tray; the others drop into an orange bin.",
      aviso:
        "In the repository's demo, with made-up companies and candidate, eleven postings score from 91 down to 15 and the best five get prepared.",
      parts: {
        tablones: {
          titulo: "Three public boards",
          texto:
            "Greenhouse, Lever and Ashby, through their public, documented APIs. No scraping and no LinkedIn automation.",
        },
        anillo: {
          titulo: "A score, from 0 to 100",
          texto:
            "Weighted rules and hard caps that come from your profile.yaml: role, sector, place, dates, languages and skills.",
        },
        porque: {
          titulo: "And the reason",
          texto:
            "Every score comes with one line that explains it: “internship ✓ · fintech ✓ · June 2027 fits · SQL, Excel”. If you disagree, you change the profile.",
        },
        descartes: {
          titulo: "The ones that do not fit",
          texto:
            "They are not lost: they stay in SQLite with their score and history, and take none of your time.",
        },
        borradores: {
          titulo: "Drafts, nothing more",
          texto:
            "A CV in PDF, a cover letter and a LinkedIn note, using only facts you wrote. It sends nothing: no forms, no emails, no messages. The last step is yours.",
        },
      },
    },
    slices: {
      resumen: "The fitted model as a sculpture: one sheet for every minute left.",
      entrada:
        "Works out how likely a 5- or 15-minute Polymarket market is to close up or down, with HAR volatility and a Student-t. It only simulates: no real money moves.",
      alt: "Twelve translucent bell-shaped sheets in a row: tall and narrow at 3 minutes, low and wide at 14, each split into a cyan half and an orange half; beads roll over them.",
      aviso:
        "Here the shape is the data: every sheet is drawn with the parameters in models/model.json, fitted in November 2026.",
      parts: {
        ahora: {
          titulo: "Now",
          texto:
            "The price at this instant. It comes from Binance, less its gap with the Chainlink price that Polymarket settles on: a few dollars that, left in, would break the sum.",
        },
        laminas: {
          titulo: "One sheet per minute",
          texto:
            "Twelve of them, from 3 to 14 minutes before the close. They all enclose the same area: the longer the wait, the lower and wider, because the price can go further.",
        },
        colas: {
          titulo: "Fat tails",
          texto:
            "The tail index goes from 3.84 to 4.23: shocks are far more common than in a normal bell. With a normal, half of the improvement is lost.",
        },
        precio: {
          titulo: "The price to beat",
          texto:
            "The rail splits every sheet in two: up (cyan) and down (orange). The share of each colour is the probability the model compares with the market.",
        },
        caminos: {
          titulo: "Does it make money?",
          texto:
            "No. The probabilities are good: 6.1% better than the naive model over 813,414 decisions at 15 minutes. But with the rules frozen, on 7 new days the edge of the study was gone: from +10.2% to zero.",
        },
      },
    },
    forge: {
      resumen: "One scene, one timeline, and out come the web page and the video.",
      entrada:
        "The template this site is built with. Every 3D scene is animated once, and the page and the video come out of it, the same frame by frame.",
      alt: "An orange core turns inside two rings; a browser window and a phone show the same object at the same instant, driven by one playhead on a timeline.",
      aviso: "Stop the time or drag it: the page and the phone always follow the same playhead.",
      parts: {
        escena: {
          titulo: "The scene does not move",
          texto:
            "It is a React Three Fiber component that draws its final pose and nothing else. That is why any instant can be drawn, in any order.",
        },
        linea: {
          titulo: "One timeline",
          texto:
            "All the motion lives in a function that fills a GSAP timeline. The web plays it; the video asks it for the exact instant of each frame.",
        },
        marcas: {
          titulo: "The beats",
          texto:
            "“forma”, “titulo”, “cierre”: beats have names, not seconds. In a reel the voice-over places them, on the right word.",
        },
        web: {
          titulo: "Output 1: the web",
          texto:
            "Next.js, live or tied to the scroll. If the device cannot keep up, it lowers the quality by itself.",
        },
        reel: {
          titulo: "Output 2: the video",
          texto:
            "Remotion renders it at 2160 × 3840 and delivers 1080 × 1920, with the voice, the captions and Instagram's safe areas.",
        },
      },
    },
    kiln: {
      resumen: "A plant that turns olive pits into the anode of a sodium battery.",
      entrada:
        "A university team project (ETSII-UPM): the basic engineering of a plant in Jaén, Spain, that turns olive pits into hard carbon for sodium-ion batteries, and its website.",
      alt: "Olive pits climb a belt into a rotary kiln with glowing orange bands, black carbon falls into a tray, and next to it a battery charges in cyan.",
      aviso:
        "The figures are the realistic case of the final report, with a precision of ±30%. The machine sums up in one kiln what the plant does in seven stages.",
      parts: {
        hueso: {
          titulo: "Olive pits",
          texto:
            "24,157 tonnes a year, by belt from the El Tejar olive-oil extractor and by lorry from five other towns in Jaén. They are cleaned, and dried with heat the process has to spare.",
        },
        horno: {
          titulo: "The heat",
          texto:
            "In the plant it takes two steps: pyrolysis at 550 °C in two drums like this one, and carbonisation at 1,300 °C in three electric furnaces. The gases are burnt to heat the rest.",
        },
        carbon: {
          titulo: "Hard carbon",
          texto:
            "4,071 tonnes a year: about 17 kg out of every 100 kg of pits that arrive. The fines that will not do are activated with steam and sold as activated carbon.",
        },
        bateria: {
          titulo: "What it is for",
          texto:
            "It is the anode of sodium-ion batteries. Sodium settles between disordered carbon layers, about 0.38 nanometres apart, and in closed pores.",
        },
        cuentas: {
          titulo: "The sums",
          texto:
            "At €8/kg: a net present value of +€30.4M and a return of 13.6%. The lowest price that breaks even is €6.30/kg. The site has a simulator to move every assumption.",
        },
      },
    },
    sheets: {
      resumen: "Nine tools for work that was done by hand, told without company data.",
      entrada:
        "Carlos is a Tech Operations Intern at PropHero, a property technology company. He sits with the person who runs a process, writes down what they need and builds the tool. Nine so far, three of them in production.",
      alt: "Three spreadsheets standing up; one by one, their orange cells fly to a screen and turn cyan, each in its row. One row stays orange until a pointer clicks on it.",
      aviso:
        "The code belongs to the company and is not shown. The machine is a drawing: it carries no data, which is why every row fills the same.",
      parts: {
        hojas: {
          titulo: "A spreadsheet per team",
          texto:
            "Almost everything starts like this: each team with its spreadsheet, and someone who puts them together by hand. The tools read those sheets and never write in them, so nobody has to change the way they work.",
        },
        informe: {
          titulo: "Weekly project report",
          texto:
            "In production. Before, it was written by hand every week. Now it reminds whoever has not updated theirs, sums up the notes with AI and sends itself every Monday. Until the last moment, a person can edit it or stop it.",
        },
        cola: {
          titulo: "Renovation queue",
          texto:
            "In production. Before, you had to open another platform to know what was stuck. Now one screen shows which projects are waiting for building work, for how long, which documents they lack and whose turn it is.",
        },
        lanzamientos: {
          titulo: "Launch readiness",
          texto:
            "In production. Before, a spreadsheet per team. Now, one place that says every morning what each property still needs before it goes on sale, and whether it will make its date. Every figure explains how it was worked out.",
        },
        ingresos: {
          titulo: "Revenue dashboard",
          texto:
            "Being validated. Before, two spreadsheets, side by side. Now invoices are matched one by one with Finance, and each difference reaches whoever can settle it. The alert closes itself once both agree.",
        },
        contrato: {
          titulo: "Revenue by contract",
          texto:
            "Being validated. Before, you had to open the contract and redo the sum. Now each term is a rule, applied sale by sale, and you can see which one a difference comes from.",
        },
        captacion: {
          titulo: "Partner pipeline",
          texto:
            "Being validated. Before, a sheet you had to know how to read. Now the funnel, the map and the last two weeks are there at a glance, and so are the contacts with no next step.",
        },
        plazos: {
          titulo: "Client timeline",
          texto:
            "Being validated. Before, the dates in the client's document were filled in by hand. Now they come worked out from those of the building work, with their source and a button to copy them.",
        },
        direccion: {
          titulo: "Leadership brief",
          texto:
            "Ready, not sending yet. Rules pick what matters, AI writes it and every figure is checked against the sheet. It does not go out until whoever signs it approves.",
        },
        factura: {
          titulo: "From sheet to invoice",
          texto:
            "A prototype, tried on one project. Before, figures were copied by hand from one sheet to another to bill them. Now the row fills itself in, and two sums made in different ways say whether everything is there.",
        },
        persona: {
          titulo: "The orange row",
          texto:
            "When two sources disagree, the tool does not pick one: it shows the difference and drafts the question for whoever can answer it. The row stays orange until a person settles it.",
        },
      },
    },
  },
};

/** The words around the machines. */
export const UI = {
  es: {
    taller: "El taller",
    lema: "Cinco proyectos y un trabajo, seis máquinas. Ábrelas.",
    intro:
      "Son proyectos de Carlos López Parga, y cada máquina hace lo que hace el suyo. Gírala, para el tiempo y pulsa sus piezas: cada una cuenta qué hace de verdad y, si es abierto, enlaza con el código. Lo naranja entra; lo cian sale.",
    abrir: "Abrir la máquina",
    piezas: "Piezas",
    piezasPista: "Pulsa una pieza y la cámara te lleva.",
    verTodo: "Ver la máquina entera",
    luego: "Siguiente",
    /** What can be tried: under the machine, or in its own place. */
    extra: {
      racks: [
        { a: "#ganador", texto: "Mira decidir al ganador" },
        { a: "#evoluciona", texto: "Evoluciona uno" },
      ],
      slices: [
        { a: "#precio", texto: "Ponle precio tú" },
        { a: "#backtest", texto: "Explora el backtest" },
        { a: "#panel", texto: "Abre el panel" },
      ],
      sorter: [
        { a: "#puntua", texto: "Puntúa una oferta" },
        { a: "#informe", texto: "Abre un informe" },
      ],
      forge: [
        { a: "/galeria/revelado", texto: "Salta de golpe en golpe" },
        { a: "/galeria/maqueta#lo-tuyo", texto: "Pon tu nombre en neón" },
        { a: "/galeria/revelado#timeline", texto: "Abre su timeline" },
      ],
      kiln: [{ a: "https://oleacarb.vercel.app/#simulador", texto: "Abre el simulador" }],
      sheets: [{ a: "#cuadra", texto: "Cuadra dos hojas" }],
    } as Extras,
    codigo: "Ver el código",
    documento: "Leer el documento",
    datos: "Ver los datos",
    repo: "Repositorio",
    perfil: "En su perfil de GitHub",
    web: "Web en directo",
    galeria: "Galería",
    parar: "Parar",
    seguir: "Seguir",
    momento: "Momento del bucle",
    segundos: (now: string, total: string) => `${now} de ${total} segundos`,
    aspecto: "Aspecto",
    aspectos: { acabado: "Acabada", arcilla: "Arcilla", malla: "Malla" },
    escena: "Máquina en 3D. Arrastra para girarla o usa las flechas del teclado.",
    pista: "Arrastra para girar",
    cargando: "Montando la máquina…",
    sin3d: "Este navegador no puede dibujar en 3D, así que la máquina no se gira. Lo que cuenta está todo aquí.",
    lento: "A este equipo le cuesta dibujar en 3D, así que esto es una grabación y la máquina no se gira. Lo que cuenta está todo aquí.",
    insistir: "Dibujarla en 3D de todos modos",
    piezasLeer: "Pulsa una pieza para leer qué hace.",
    siguiente: "Siguiente máquina",
    anterior: "Máquina anterior",
    todas: "Todas las máquinas",
    medidas: (tris: string, parts: number, kb: string) =>
      `${tris} triángulos · ${parts} piezas en movimiento · ${kb} kB`,
    como: "Cómo están hechas",
    comoTexto:
      "Son escenas de Blender escritas en Python, sin modelar a mano. El mismo código que hace las imágenes del perfil exporta la geometría, el movimiento fotograma a fotograma y la sombra de cada rincón, y aquí una timeline de GSAP las mueve.",
    comoEnlace: "Ver los scripts",
    comoPasos: "Verlo paso a paso, con la máquina delante",
    deQuien: "Las figuras son originales y el código es abierto.",
  },
  en: {
    taller: "The workshop",
    lema: "Five projects and a job, six machines. Open them up.",
    intro:
      "They are Carlos López Parga's projects, and each machine does what its project does. Turn it, stop the time and click its parts: each one tells what it really does and, if it is open, links to the code. Orange goes in; cyan comes out.",
    abrir: "Open the machine",
    piezas: "Parts",
    piezasPista: "Click a part and the camera takes you there.",
    verTodo: "See the whole machine",
    luego: "Next",
    extra: {
      racks: [
        { a: "#ganador", texto: "Watch the winner decide" },
        { a: "#evoluciona", texto: "Evolve one" },
      ],
      slices: [
        { a: "#precio", texto: "Price it yourself" },
        { a: "#backtest", texto: "Explore the backtest" },
        { a: "#panel", texto: "Open the dashboard" },
      ],
      sorter: [
        { a: "#puntua", texto: "Score a posting" },
        { a: "#informe", texto: "Open a report" },
      ],
      forge: [
        { a: "/gallery/revelado", texto: "Jump from beat to beat" },
        { a: "/gallery/maqueta#lo-tuyo", texto: "Put your name in neon" },
        { a: "/gallery/revelado#timeline", texto: "Open its timeline" },
      ],
      kiln: [{ a: "https://oleacarb.vercel.app/en#simulador", texto: "Open the simulator" }],
      sheets: [{ a: "#cuadra", texto: "Match two sheets" }],
    } as Extras,
    codigo: "See the code",
    documento: "Read the document",
    datos: "See the data",
    repo: "Repository",
    perfil: "On his GitHub profile",
    web: "Live site",
    galeria: "Gallery",
    parar: "Stop",
    seguir: "Play",
    momento: "Moment of the loop",
    segundos: (now: string, total: string) => `${now} of ${total} seconds`,
    aspecto: "Finish",
    aspectos: { acabado: "Finished", arcilla: "Clay", malla: "Wireframe" },
    escena: "Machine in 3D. Drag to turn it, or use the arrow keys.",
    pista: "Drag to turn",
    cargando: "Putting the machine together…",
    sin3d: "This browser cannot draw in 3D, so the machine does not turn. Everything it tells is here.",
    lento: "This device struggles to draw in 3D, so this is a recording and the machine does not turn. Everything it tells is here.",
    insistir: "Draw it in 3D anyway",
    piezasLeer: "Click a part to read what it does.",
    siguiente: "Next machine",
    anterior: "Previous machine",
    todas: "All the machines",
    medidas: (tris: string, parts: number, kb: string) => `${tris} triangles · ${parts} moving parts · ${kb} kB`,
    como: "How they are made",
    comoTexto:
      "They are Blender scenes written in Python, with nothing modelled by hand. The same code that makes the pictures of the profile exports the geometry, the motion frame by frame and the shade of every corner, and here a GSAP timeline moves them.",
    comoEnlace: "See the scripts",
    comoPasos: "See it step by step, with the machine in front of you",
    deQuien: "The figures are original and the code is open.",
  },
} as const;

export type Ui = (typeof UI)[Lang];
