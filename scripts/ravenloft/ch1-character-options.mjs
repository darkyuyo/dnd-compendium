// Ravenloft: The Horrors Within — Chapter 1 (Character Options), Spanish translation.
// Unofficial translation using the Spanish 2024 Player's Handbook terminology.
// Run: node scripts/ravenloft/ch1-character-options.mjs  (idempotent)
import fs from "fs";
import path from "path";

const L = (es, en = "") => ({ es, en });
const SRC = "ravenloft";

// ─── Subclasses ──────────────────────────────────────────────────────────────

const subclasses = [
  {
    slug: "reanimador",
    name: L("Reanimador", "Reanimator"),
    classSlug: "artificiero",
    className: L("Artificiero", "Artificer"),
    description: L(
      "Reensambla cadáveres y alza a los muertos.\n\nLos reanimadores desafían las leyes de la naturaleza en su búsqueda de experimentos macabros. Estos sombríos artificieros cosen sirvientes con partes de cadáveres distintos, usan magia inmunda para fortalecer a los vivos y transforman el arte de la nigromancia en una ciencia aterradora.\n\nLa clase Artificiero se detalla en Eberron: Forge of the Artificer; no forma parte del Manual del Jugador.",
      "Reassemble Corpses and Raise the Dead",
    ),
    features: [
      [3, "Conjuros de reanimador", "Reanimator Spells",
        "Cuando alcances un nivel de artificiero indicado en la tabla «Conjuros de reanimador», a partir de entonces siempre tendrás preparados los conjuros que aparecen en ella.\n\n• Nivel 3: Falsa vida, Piedad con los moribundos, Rayo de hechicería\n• Nivel 5: Sordera/ceguera, Potenciar característica\n• Nivel 9: Animar a los muertos, Relámpago\n• Nivel 13: Marchitar, Guarda contra la muerte\n• Nivel 17: Caparazón antivida, Alzar a los muertos"],
      [3, "Habilidades del reanimador", "Reanimator's Skill Set",
        "Obtienes los siguientes beneficios.\n\nDescarga vital. Cuando lances Piedad con los moribundos, puedes modificar el conjuro para que envíe una descarga eléctrica a través del objetivo y lo reanime. El objetivo recupera tantos puntos de golpe como tu nivel de artificiero, y cada criatura que elijas en una emanación de 3 m que se origine en el objetivo hace una tirada de salvación de Destreza contra tu CD de salvación de conjuros; si la falla, sufre 2d4 de daño de relámpago y, si la supera, la mitad.\n\nPuedes modificar el conjuro de este modo tantas veces como tu modificador por Inteligencia y recuperas todos los usos gastados cuando terminas un descanso largo. El daño de relámpago de este rasgo aumenta en 1d4 cuando alcanzas los niveles 11 (3d4) y 17 (4d4) de artificiero.\n\nHerramientas del reanimador. Obtienes competencia con las herramientas de alquimista. Si ya tenías esta competencia, obtienes competencia con otro tipo de herramientas de artesano que elijas."],
      [3, "Compañero reanimado", "Reanimated Companion",
        "Usando herramientas de manitas u otro tipo de herramientas de artesano con las que tengas competencia, puedes llevar a cabo una acción de magia para crear un compañero reanimado (ver su perfil más abajo) gracias al poder de la nigromancia y la ciencia. El compañero aparece en un espacio sin ocupar a 1,5 m o menos de ti. Tú decides su aspecto; tus elecciones no afectan a sus estadísticas de juego.\n\nEl compañero es amistoso contigo y con tus aliados y te obedece. Dura hasta que terminas un descanso largo o hasta que llevas a cabo una acción de magia para despedirlo antes, momento en el que se desploma inofensivamente convertido en un montón de vísceras. Si mueres, cae a 0 puntos de golpe y muere de inmediato (lo que activa su rasgo Estallido mortal).\n\nUna vez que creas un compañero, no puedes volver a hacerlo hasta que termines un descanso largo, a menos que gastes un espacio de conjuro para crear uno. Solo puedes tener un compañero a la vez y no puedes crear otro mientras tu compañero esté presente.\n\nEl compañero en combate. En combate, el compañero actúa durante tu turno. Puede moverse y llevar a cabo su reacción por sí mismo, pero la única acción que realiza es Esquivar, a menos que lleves a cabo una acción adicional para ordenarle que haga otra acción. Si tienes el estado de incapacitado, el compañero actúa por su cuenta y no se limita a la acción de Esquivar.\n\nCompañero reanimado\n\n• Muerto viviente Mediano, neutral\n• CA: 10 + tu modificador por Inteligencia\n• PG: 5 + cinco veces tu nivel de artificiero (el compañero tiene tantos dados de golpe [d8] como tu nivel de artificiero)\n• Velocidad: 9 m\n• FUE 11 (+0), DES 10 (+0), CON 16 (+3; salvación +3), INT 4 (−3), SAB 10 (+0), CAR 6 (−2)\n• Resistencias: necrótico, veneno\n• Inmunidades: relámpago; hechizado, cansancio, envenenado\n• Sentidos: visión ciega 18 m; Percepción pasiva 10\n• Idiomas: entiende los idiomas que tú conoces\n• VD: ninguno (PX 0; su bonificador por competencia es igual al tuyo)\n\nEstallido mortal. El compañero explota cuando muere. Tirada de salvación de Destreza: CD igual a tu CD de salvación de conjuros, cada criatura en una emanación de 3 m que se origine en el compañero. Fallo: 2d4 de daño necrótico. Éxito: la mitad del daño.\n\nAbsorción de relámpagos. Siempre que el compañero sufra daño de relámpago, recupera tantos puntos de golpe como el daño de relámpago causado.\n\nZarpazo espantoso (acción). Tirada de ataque cuerpo a cuerpo: bonificador igual a tu modificador de ataque de conjuros, alcance 1,5 m. Impacto: 1d4 + tu modificador por Inteligencia de daño necrótico, y el objetivo no puede realizar ataques de oportunidad hasta el comienzo de su siguiente turno."],
      [5, "Modificaciones extrañas", "Strange Modifications",
        "Siempre que crees un compañero reanimado, este obtiene una de las siguientes opciones a tu elección; elígela al crearlo.\n\nConducto arcano. Puedes lanzar conjuros como si estuvieras en el espacio del compañero, pero debes usar tus propios sentidos. Una vez por turno, cuando lances un conjuro de artificiero de la escuela de evocación o de nigromancia y causes daño mientras tu compañero esté a 36 m o menos de ti, puedes sumar tu modificador por Inteligencia a una tirada de daño de ese conjuro.\n\nFerocidad. El dado de daño del Zarpazo espantoso del compañero aumenta a 1d6."],
      [9, "Reanimación mejorada", "Improved Reanimation",
        "El daño del Estallido mortal de tu compañero reanimado aumenta a 4d4. El daño necrótico que causa tu compañero ignora la resistencia."],
      [9, "Modificaciones macabras", "Macabre Modifications",
        "Experimentas con tu compañero y lo alteras aún más. Siempre que crees un compañero reanimado, ahora obtiene dos opciones de Modificaciones extrañas en lugar de una. Además, al elegirlas, también puedes escoger entre las siguientes opciones.\n\nHinchado. El compañero pasa a ser Grande. Siempre que impacte a una criatura Grande o más pequeña con su acción Zarpazo espantoso, esa criatura es empujada hasta 3 m en dirección opuesta al compañero. Además, puedes sumar tu modificador por Inteligencia al daño que causa el Estallido mortal del compañero.\n\nDescarnado. La velocidad del compañero aumenta a 13,5 m y obtiene una velocidad trepando igual a su velocidad. Puede trepar por superficies difíciles, incluso por los techos, sin necesidad de hacer una prueba de característica. Además, siempre que una criatura que elijas empiece su turno en una emanación de 3 m que se origine en tu compañero, debe superar una tirada de salvación de Sabiduría contra tu CD de salvación de conjuros o tendrá el estado de asustado hasta el comienzo de su siguiente turno.\n\nViscoso. El compañero obtiene una velocidad nadando igual a su velocidad y puede moverse a través de un espacio de solo 2,5 cm de ancho sin gastar movimiento adicional. Además, siempre que el compañero reciba un impacto de una tirada de ataque de una criatura que esté a 3 m o menos de él, el atacante sufre tanto daño de ácido como tu modificador por Inteligencia."],
      [15, "Reanimación perfeccionada", "Refined Reanimation",
        "Dominas la ciencia de la revivificación, lo que te otorga los siguientes beneficios.\n\nResurrección facilitada. Puedes lanzar Alzar a los muertos una vez sin gastar un espacio de conjuro y sin componentes materiales, siempre que uses herramientas de manitas u otro tipo de herramientas de artesano con las que tengas competencia como canalizador mágico. Una vez que uses este rasgo, no podrás volver a hacerlo hasta que termines un descanso largo.\n\nTransferencia vital. Puedes absorber la magia que anima a tu compañero reanimado para fortalecerte. Cuando tú o tu compañero sufráis daño, puedes llevar a cabo una reacción para obtener tantos puntos de golpe como los puntos de golpe actuales de tu compañero. Después, el compañero cae a 0 puntos de golpe y muere de inmediato (lo que activa su rasgo Estallido mortal).\n\nModificaciones superiores. Siempre que crees un compañero reanimado, ahora obtiene tres opciones de Modificaciones extrañas."],
    ],
  },
  {
    slug: "colegio-de-los-espiritus",
    name: L("Colegio de los Espíritus", "College of Spirits"),
    classSlug: "bardo",
    className: L("Bardo", "Bard"),
    description: L(
      "Invoca a los espíritus del más allá.\n\nLos bardos del Colegio de los Espíritus conjuran espíritus legendarios para cambiar el mundo. Pero estas entidades son caprichosas, y lo que un bardo invoca no siempre está del todo bajo su control.",
      "Call Forth Spirits from Beyond the Grave",
    ),
    features: [
      [3, "Canalizador", "Channeler",
        "Aprendes a contactar con los espíritus de ultratumba, lo que permite que su poder y su conocimiento fluyan a través de ti. Obtienes los siguientes beneficios.\n\nSusurros guía. Conoces el truco Guía. Tiene un alcance de 18 m cuando lo lanzas.\n\nCanalizador espiritual. Empleas herramientas que te ayudan a canalizar espíritus. Obtienes un juego (naipes) y tienes competencia con él. Puedes usarlo, o uno de los siguientes objetos, como canalizador mágico para tus conjuros de bardo: canalizador arcano (cristal u orbe), vela o pluma."],
      [3, "Espíritus del más allá", "Spirits from Beyond",
        "Puedes invocar a los espíritus de los muertos para que te fortalezcan a ti y a tus aliados. Cuando lleves a cabo una acción adicional para dar a una criatura un dado de Inspiración bárdica, puedes invocar los poderes de un espíritu aleatorio. Para determinar qué espíritu canalizas, tira el dado de Inspiración bárdica y consulta la tabla «Espíritus del más allá». El espíritu permanece canalizado hasta que lo liberes o hasta que termines un descanso corto o largo.\n\nCanalización controlada. Como acción adicional, puedes gastar un uso de tu Inspiración bárdica y canalizar un espíritu concreto. Si lo haces, elige el espíritu de la tabla en lugar de tirar. El número correspondiente al espíritu elegido debe ser menor o igual que el número más alto de tu dado de Inspiración bárdica; por ejemplo, si tu dado de Inspiración bárdica es un d8, puedes canalizar cualquier espíritu hasta la Sombra (incluida).\n\nLiberar un espíritu. Como acción de magia, puedes liberar uno de tus espíritus canalizados. Elige como objetivo del espíritu a una criatura que puedas ver a 9 m o menos de ti. Entonces, el espíritu surte efecto; si el efecto requiere una tirada de salvación, la CD es igual a tu CD de salvación de conjuros de bardo.\n\nTabla «Espíritus del más allá» (dado de Inspiración bárdica: espíritu y efecto al liberarlo):\n\n• 1 — Amado. El objetivo recupera tantos puntos de golpe como el resultado de una tirada de tu dado de Inspiración bárdica más tu modificador por Carisma.\n• 2 — Tirador certero. El objetivo sufre tanto daño de fuerza como el resultado de una tirada de tu dado de Inspiración bárdica más tu modificador por Carisma.\n• 3 — Vengador. Hasta el final de tu siguiente turno, cualquier criatura que impacte al objetivo con una tirada de ataque cuerpo a cuerpo sufre tanto daño de fuerza como el resultado de una tirada de tu dado de Inspiración bárdica.\n• 4 — Renegado. El objetivo puede llevar a cabo inmediatamente una reacción para teletransportarse hasta 9 m a un espacio sin ocupar que pueda ver.\n• 5 — Adivina. El objetivo tiene ventaja en las pruebas con d20 hasta el comienzo de tu siguiente turno.\n• 6 — Viajero. El objetivo obtiene tantos puntos de golpe temporales como el resultado de una tirada de tu dado de Inspiración bárdica más tu nivel de bardo. Mientras tenga estos puntos de golpe temporales, su velocidad aumenta en 3 m.\n• 7 — Embaucador. El objetivo hace una tirada de salvación de Sabiduría. Si la falla, sufre tanto daño psíquico como el resultado de dos tiradas de tu dado de Inspiración bárdica y tiene el estado de hechizado hasta el comienzo de tu siguiente turno. Si la supera, solo sufre la mitad del daño.\n• 8 — Sombra. El objetivo tiene el estado de invisible hasta el final de su siguiente turno o hasta que haga una tirada de ataque, cause daño o lance un conjuro. Cuando termine la invisibilidad, cada criatura en una emanación de 1,5 m que se origine en el objetivo debe superar una tirada de salvación de Constitución o sufrir tanto daño necrótico como el resultado de dos tiradas de tu dado de Inspiración bárdica.\n• 9 — Pirómano. El objetivo hace una tirada de salvación de Destreza y sufre tanto daño de fuego como el resultado de cuatro tiradas de tu dado de Inspiración bárdica si la falla, o la mitad si la supera.\n• 10 — Cobarde. El objetivo y cada criatura que elijas en una emanación de 9 m que se origine en él deben superar una tirada de salvación de Sabiduría o tendrán el estado de asustado hasta el comienzo de tu siguiente turno. Mientras una criatura esté asustada, su velocidad se reduce a la mitad (redondeando hacia abajo) y solo puede llevar a cabo una acción o una acción adicional, no ambas.\n• 11 — Bruto. Cada criatura que elijas en una emanación de 9 m que se origine en el objetivo hace una tirada de salvación de Fuerza. Si la falla, sufre tanto daño de trueno como el resultado de tres tiradas de tu dado de Inspiración bárdica y tiene el estado de derribado. Si la supera, solo sufre la mitad del daño.\n• 12 — Sacerdote. El objetivo recupera tantos puntos de golpe como el resultado de dos tiradas de tu dado de Inspiración bárdica y termina en él uno de los siguientes estados a tu elección: aturdido, cegado, ensordecido, envenenado, hechizado o paralizado."],
      [6, "Canalización potenciada", "Empowered Channeling",
        "Tu capacidad para canalizar espíritus mejora. Obtienes los siguientes beneficios.\n\nPoder del más allá. Una vez por turno, cuando lances con un espacio de conjuro un conjuro de bardo que cause daño o restablezca puntos de golpe, tira 1d6. Obtienes un bonificador igual al resultado a una de las tiradas de daño del conjuro o al total de puntos de golpe que restablezca.\n\nManifestación espiritual. Siempre tienes preparado el conjuro Espíritus guardianes. Puedes lanzarlo una vez sin espacio de conjuro y recuperas la capacidad de hacerlo así cuando terminas un descanso largo.\n\nSiempre que lances el conjuro, puedes modificarlo para que los espíritus también protejan de las amenazas terrenales. Cuando lo lanzas así, tú y tus aliados que estéis dentro de la emanación del conjuro tenéis cobertura media. Una vez que modifiques el conjuro de este modo, no podrás volver a hacerlo hasta que termines un descanso corto o largo."],
      [14, "Conexión mística", "Mystical Connection",
        "Dominas a los espíritus que invocas. Siempre que tires en la tabla «Espíritus del más allá», puedes tirar el dado dos veces y elegir cuál de los dos efectos otorgas. Si sacas el mismo número en ambos dados, puedes elegir cualquier efecto de la tabla."],
    ],
  },
  {
    slug: "dominio-de-la-tumba",
    name: L("Dominio de la Tumba", "Grave Domain"),
    classSlug: "clerigo",
    className: L("Clérigo", "Cleric"),
    description: L(
      "Encarna las fuerzas divinas de la muerte.\n\nEl Dominio de la Tumba se ocupa del límite entre la vida y la muerte. Para quienes recurren a su poder, la muerte es una parte natural e inevitable del multiverso. Estos clérigos se proponen destruir a los muertos vivientes y guiar a los espíritus.\n\nLa magia de este dominio también permite a estos clérigos mantener la muerte a raya durante un tiempo. Pero se trata de un simple aplazamiento de la muerte, no de su negación, pues la tumba siempre reclama lo que le corresponde.",
      "Embody Deific Forces of Death",
    ),
    features: [
      [3, "Conjuros del Dominio de la Tumba", "Grave Domain Spells",
        "Tu conexión con este dominio divino garantiza que siempre tengas ciertos conjuros listos. Cuando alcances un nivel de clérigo indicado en la tabla «Conjuros del Dominio de la Tumba», a partir de entonces siempre tendrás preparados los conjuros que aparecen en ella.\n\n• Nivel 3: Detectar el bien y el mal, Falsa vida, Dulce descanso, Rayo debilitador, Piedad con los moribundos\n• Nivel 5: Revivir, Toque vampírico\n• Nivel 7: Marchitar, Guarda contra la muerte\n• Nivel 9: Disipar el bien y el mal, Alzar a los muertos"],
      [3, "Círculo de mortalidad", "Circle of Mortality",
        "Puedes manipular el equilibrio entre la vida y la muerte, lo que te otorga los siguientes beneficios.\n\nAtracción de la muerte. Una vez por turno, cuando causes daño a una criatura a la que le falte algún punto de golpe lanzando un conjuro o impactando con una tirada de ataque, esa criatura sufre 1d4 de daño necrótico adicional. Este daño adicional aumenta a 1d6 cuando alcanzas el nivel 11 de clérigo.\n\nRegreso a la vida. Puedes lanzar Piedad con los moribundos como acción adicional.\n\nAdemás, cuando normalmente tirarías uno o más dados para restablecer puntos de golpe a una criatura que tenga 0 puntos de golpe con un conjuro o con Canalizar divinidad, no tires esos dados para la curación; en su lugar, usa el número más alto posible de cada dado. Por ejemplo, en vez de restablecer 2d4 puntos de golpe a una criatura que tenga 0 puntos de golpe con un conjuro, restableces 8."],
      [3, "Camino a la tumba", "Path to the Grave",
        "Como acción adicional, muestras tu símbolo sagrado y gastas un uso de Canalizar divinidad para maldecir a una criatura que puedas ver a 9 m o menos de ti hasta el comienzo de tu siguiente turno. Mientras esté maldita, la criatura tiene desventaja en las tiradas de ataque y de salvación.\n\nCuando tú o un aliado que puedas ver impactéis al objetivo maldito con una tirada de ataque, puedes poner fin a la maldición antes de tiempo (no requiere acción) para que el ataque cause tanto daño necrótico o radiante adicional (a tu elección) como tu nivel de clérigo."],
      [6, "Centinela a las puertas de la muerte", "Sentinel at Death's Door",
        "Cuando tú o una criatura maltrecha que puedas ver a 18 m o menos de ti recibáis el impacto de una tirada de ataque, puedes llevar a cabo una reacción para reducir a la mitad el daño de ese ataque (redondeando hacia abajo). Si la tirada de ataque que activa este rasgo era un crítico, se cancelan los efectos que activaría un crítico.\n\nPuedes usar este rasgo tantas veces como tu modificador por Sabiduría (mínimo una vez). Recuperas todos los usos gastados cuando terminas un descanso largo."],
      [17, "Segador divino", "Divine Reaper",
        "Tu profunda conexión con este dominio te convierte en un heraldo consagrado de la muerte, lo que te otorga los siguientes beneficios.\n\nNigromancia potenciada. Cuando lances un conjuro de nivel 5 o inferior de la escuela de nigromancia que tenga como objetivo a una criatura, o cuando lances un conjuro de la tabla «Conjuros del Dominio de la Tumba», puedes gastar un uso de Canalizar divinidad para elegir como objetivo a una segunda criatura que esté dentro del alcance del conjuro. Si el conjuro requiere componentes materiales costosos o que se consumen, debes proporcionarlos para cada objetivo.\n\nGuardián de almas. Cuando un enemigo muera a 18 m o menos de ti, tú o una criatura que puedas ver a 18 m o menos de ti recuperáis tantos puntos de golpe como el doble de tu nivel de clérigo. No puedes usar este rasgo si tienes el estado de incapacitado. Una vez que lo uses, no podrás volver a hacerlo hasta que termines un descanso corto o largo, a menos que gastes un espacio de conjuro de nivel 6 o superior (no requiere acción) para recuperar el uso."],
    ],
  },
  {
    slug: "guardian-de-las-hondonadas",
    name: L("Guardián de las Hondonadas", "Hollow Warden"),
    classSlug: "explorador",
    className: L("Explorador", "Ranger"),
    description: L(
      "Recurre al poder de antiguos terrores salvajes.\n\nLas leyendas cuentan que los terrores más antiguos y sanguinarios acechan en lo más profundo de los lugares ancestrales de la tierra. Los guardianes de las hondonadas veneran a estos seres y obtienen poder de ellos, lo que los transforma en guardianes despiadados y monstruosos que rondan costas escarpadas, riscos montañosos y otros lugares oscuros y salvajes.",
      "Draw on the Might of Ancient Wild Terrors",
    ),
    features: [
      [3, "Conjuros del guardián de las hondonadas", "Hollow Warden Spells",
        "Cuando alcances un nivel de explorador indicado en la tabla «Conjuros del guardián de las hondonadas», a partir de entonces siempre tendrás preparado el conjuro que aparece en ella.\n\n• Nivel 3: Castigo furioso\n• Nivel 5: Alterar el propio aspecto\n• Nivel 9: Corcel fantasma\n• Nivel 13: Dominar bestia\n• Nivel 17: Golpe de viento acerado"],
      [3, "Ira de lo salvaje", "Wrath of the Wild",
        "Obtienes poder de los extraños y antiguos horrores de la tierra, lo que hace que te broten excrecencias antinaturales, como astas ensangrentadas o colmillos pútridos, o que tu sombra se alargue o se retuerza a tu alrededor. Como acción adicional, puedes gastar un uso de Enemigo predilecto para transformarte en una forma espantosa y obtener los siguientes beneficios durante 1 minuto o hasta que tengas el estado de incapacitado, mueras o pongas fin a la transformación (no requiere acción).\n\nArmadura ancestral. Obtienes un bonificador de +1 a la CA, ya que tu cuerpo queda envuelto en corteza podrida y cerdas bestiales. Este bonificador aumenta a +2 cuando alcanzas el nivel 11 de explorador.\n\nRepresalia acechante. Justo después de que una criatura que puedas ver a 1,5 m o menos de ti os cause daño a ti o a uno de tus aliados, puedes realizar un ataque de oportunidad contra ella.\n\nAura inquietante. Cuando te transformas y al comienzo de cada uno de tus turnos posteriores, cada criatura que elijas en una emanación de 3 m que se origine en ti hace una tirada de salvación de Sabiduría contra tu CD de salvación de conjuros. Si la falla, tiene el estado de asustado hasta el comienzo de tu siguiente turno."],
      [7, "Poderío hambriento", "Hungering Might",
        "Obtienes un bonificador a las tiradas de salvación de Constitución igual a tu modificador por Sabiduría (mínimo +1).\n\nAdemás, una vez por turno, cuando impactes a una criatura con una tirada de ataque mientras estés transformado gracias a Ira de lo salvaje, recuperas tantos puntos de golpe como 1d10 + tu modificador por Sabiduría, siempre que estés maltrecho al impactar."],
      [11, "Podredumbre y violencia", "Rot and Violence",
        "Tu devoción por los seres salvajes y sobrenaturales te altera aún más. Cuando estés transformado gracias a Ira de lo salvaje, obtienes los siguientes beneficios adicionales.\n\nAura amenazadora. Cuando una criatura falle su tirada de salvación contra tu Aura inquietante, tampoco puede recuperar puntos de golpe ni llevar a cabo reacciones hasta el comienzo de tu siguiente turno.\n\nRaíces estranguladoras. Cuando impactes a una criatura con una tirada de ataque usando un arma, puedes activar la propiedad de maestría Debilitar o Ralentizar además de otra propiedad de maestría distinta que estés usando con esa arma."],
      [15, "Poderío ancestral", "Ancient Might",
        "Quedas completamente imbuido del antiguo y terrible poder de lo salvaje, lo que te otorga los siguientes beneficios.\n\nGolpes ominosos. Cuando impactes con una tirada de ataque a una criatura que tenga el estado de asustado, ese ataque causa daño adicional igual a tu modificador por Sabiduría.\n\nIra persistente. Si tus puntos de golpe se reducen a 0 sin morir en el acto mientras estás transformado gracias a Ira de lo salvaje, puedes rebosar de poder salvaje. En su lugar, tus puntos de golpe pasan a ser el doble de tu nivel de explorador. Una vez que uses este rasgo, no podrás volver a hacerlo hasta que termines un descanso largo. También puedes gastar un espacio de conjuro de nivel 4 o superior (no requiere acción) para recuperar el uso de este rasgo.\n\nAtemporal. Tienes inmunidad al estado de cansancio."],
    ],
  },
  {
    slug: "fantasma",
    name: L("Fantasma", "Phantom"),
    classSlug: "picaro",
    className: L("Pícaro", "Rogue"),
    description: L(
      "Abraza la muerte y empuña un poder fantasmal.\n\nAlgunos pícaros recorren el velo entre la vida y la muerte, conduciendo a sus adversarios a la tumba y deslizándose por el mundo tan indetectables como un espíritu. En esa búsqueda, un pícaro puede descubrir una conexión mística con la propia muerte. Quien la descubre queda inmerso en energía negativa, impregna sus golpes de energía mortal y roba conocimiento a las almas de los difuntos. Los gremios de ladrones valoran a los pícaros de este tipo como espías y recopiladores de información muy eficaces.",
      "Embrace Death and Wield Ghostly Power",
    ),
    features: [
      [3, "Lamentos de ultratumba", "Wails from the Grave",
        "Justo después de causar daño de Ataque furtivo a una criatura en tu turno, puedes elegir como objetivo a una segunda criatura que puedas ver a 9 m o menos de la primera. Tira la mitad de los dados de daño de Ataque furtivo que te correspondan por nivel (redondeando hacia arriba); la segunda criatura sufre tanto daño necrótico como el total de la tirada, mientras los lamentos de los muertos resuenan a su alrededor.\n\nPuedes usar este rasgo tantas veces como tu modificador por Destreza (mínimo una vez) y recuperas todos los usos gastados cuando terminas un descanso largo."],
      [3, "Susurros de los muertos", "Whispers of the Dead",
        "Siempre que termines un descanso corto o largo, puedes elegir una competencia con una habilidad o herramienta de la que carezcas y obtenerla, ya que una presencia fantasmal comparte su conocimiento contigo. Pierdes esta competencia cuando vuelves a usar este beneficio para elegir una competencia distinta."],
      [9, "Recuerdos de los difuntos", "Tokens of the Departed",
        "Los espíritus de los muertos se sienten atraídos por ti, y los ecos de sus vidas pasadas se manifiestan mágicamente como extrañas baratijas con un poder resonante.\n\nObtienes dos baratijas de alma. Una baratija de alma es un objeto Diminuto (el DM determina su forma o te pide que tires en la tabla «Baratijas» del Manual del Jugador para generarla). Si te alejas más de 9 m de una baratija, esta se teletransporta inmediatamente a ti y aparece en algún lugar sobre tu persona.\n\nUsar las baratijas de alma. Puedes usar las baratijas de alma de las siguientes formas:\n\n• Toque de difuntos. Cuando causes daño de Ataque furtivo en tu turno, puedes destruir una baratija de alma y usar de inmediato Lamentos de ultratumba sin gastar un uso de ese rasgo.\n• Esencia vital. Mientras tengas al menos una baratija de alma, tienes ventaja en las tiradas de salvación contra muerte y en las tiradas de salvación de Constitución.\n• Consulta espiritual. Puedes llevar a cabo una acción de magia para destruir una baratija de alma y lanzar de inmediato el conjuro Augurio, sin necesidad de componentes y usando Constitución como modificador de lanzamiento de conjuros. Si conoces a la criatura con la que está asociada la baratija, puedes hacer una pregunta a su espíritu en lugar de lanzar el conjuro. En ese caso, el espíritu se te aparece y responde de la forma más concisa posible en un idioma que conociera en vida.\n\nObtener más baratijas de alma. Cuando muera una criatura que puedas ver a 9 m o menos de ti, puedes llevar a cabo una reacción para obtener otra baratija de alma, reclamando un fragmento del espíritu que se marcha. La nueva baratija aparece en algún lugar sobre tu persona.\n\nPuedes tener un máximo de dos baratijas de alma a la vez. Si intentas obtener una baratija estando en tu máximo, una de las que ya tienes se destruye de inmediato y es sustituida por la nueva. El número máximo de baratijas aumenta cuando alcanzas los niveles 13 (tres baratijas) y 17 (cuatro baratijas) de pícaro.\n\nSiempre que termines un descanso largo con menos de dos baratijas de alma, obtienes baratijas hasta tener dos."],
      [9, "Voz de la muerte", "Voice of Death",
        "Puedes lanzar Hablar con los muertos una vez sin espacio de conjuro, sin necesidad de componentes y usando Destreza como modificador de lanzamiento de conjuros. Recuperas la capacidad de lanzarlo así cuando terminas un descanso corto o largo.\n\nCuando lances el conjuro, puedes elegir como objetivo una de tus baratijas de alma de Recuerdos de los difuntos en lugar de un cadáver, lo que permite responder al espíritu de la criatura asociada a la baratija."],
      [13, "Paseo fantasmal", "Ghost Walk",
        "Como acción adicional, adoptas una forma espectral y obtienes los beneficios siguientes durante 10 minutos o hasta que les pongas fin (no requiere acción). Una vez que uses este rasgo, no podrás volver a hacerlo hasta que termines un descanso largo, a menos que destruyas una de tus baratijas de alma de Recuerdos de los difuntos (no requiere acción) para recuperar su uso.\n\nVuelo. Obtienes una velocidad volando de 3 m y puedes levitar.\n\nForma difusa. Las tiradas de ataque contra ti tienen desventaja.\n\nMovimiento incorpóreo. Puedes moverte a través de criaturas y objetos como si fueran terreno difícil, pero sufres 1d10 de daño de fuerza si terminas tu turno dentro de una criatura o un objeto."],
      [17, "Amigo de la muerte", "Death's Friend",
        "Tu vínculo con la muerte se ha vuelto tan estrecho que obtienes los siguientes beneficios.\n\nLamento de la muerte. Cuando uses Lamentos de ultratumba, puedes causar el daño necrótico del rasgo tanto a la primera criatura como a la segunda.\n\nAtracción de la muerte. Cuando tires iniciativa, obtienes una baratija de alma para Recuerdos de los difuntos si no te queda ninguna."],
    ],
  },
  {
    slug: "hechiceria-sombria",
    name: L("Hechicería sombría", "Shadow Sorcery"),
    classSlug: "hechicero",
    className: L("Hechicero", "Sorcerer"),
    description: L(
      "Doblega la fatalidad y la oscuridad a tu voluntad.\n\nTu magia innata procede de las fuerzas más nebulosas e inescrutables del Páramo Sombrío o de otras regiones de oscuridad sobrenatural. Puede que tu linaje se remonte a una entidad de un lugar así, o quizá te expusiste a la siniestra energía de un dragón de las sombras y te transformó. Tu magia sombría te permite controlar la oscuridad, la no muerte y la desdicha.",
      "Bend Doom and Darkness to Your Will",
    ),
    features: [
      [3, "Conjuros sombríos", "Shadow Spells",
        "Cuando alcances un nivel de hechicero indicado en la tabla «Conjuros sombríos», a partir de entonces siempre tendrás preparados los conjuros que aparecen en ella.\n\n• Nivel 3: Perdición, Oscuridad, Infligir heridas, Pasar sin rastro\n• Nivel 5: Hambre de Hadar, Indetectable\n• Nivel 7: Invisibilidad mejorada, Asesino fantasmal\n• Nivel 9: Contagio, Creación"],
      [3, "Poder de las sombras", "Power of Shadow",
        "Obtienes los siguientes beneficios.\n\nOjos de la oscuridad. Tienes visión en la oscuridad con un alcance de 36 m y visión ciega con un alcance de 3 m. Además, si un conjuro que lances crea un área de oscuridad, puedes ver con normalidad a través de la oscuridad de ese conjuro.\n\nFortaleza de la tumba. Si fueras a caer a 0 puntos de golpe sin morir en el acto, puedes hacer una tirada de salvación de Carisma (CD 5 + el daño sufrido). Si la superas, tus puntos de golpe pasan a ser tu modificador por Carisma + tu nivel de hechicero. Tras superar esta tirada, no podrás volver a usar este beneficio hasta que termines un descanso largo."],
      [6, "Bestias de mal agüero", "Beasts of Ill Omen",
        "Puedes invocar a una criatura de sombra aulladora para que persiga a tus enemigos. Puedes gastar 3 puntos de hechicería para lanzar Invocar bestia como acción adicional sin gastar un espacio de conjuro, sin preparar el conjuro y sin componentes materiales. La criatura invocada aparece como una bestia hecha de sombra, y los enemigos que estén a 1,5 m o menos de ella tienen desventaja en las tiradas de salvación contra los conjuros que lances.\n\nSiempre que lances el conjuro, puedes modificarlo para que no requiera concentración. Si lo haces, la duración del conjuro pasa a ser de 1 minuto para ese lanzamiento y el conjuro termina antes si vuelves a lanzarlo."],
      [14, "Paso sombrío", "Shadow Walk",
        "Mientras estés en luz tenue o en oscuridad, puedes llevar a cabo una acción adicional para teletransportarte hasta 36 m a un espacio sin ocupar que puedas ver y que también esté en luz tenue o en oscuridad."],
      [18, "Forma umbría", "Umbral Form",
        "Cuando uses Hechicería innata, puedes adoptar una forma sombría y obtener los beneficios siguientes mientras tu Hechicería innata esté activa o hasta que pongas fin a la forma (no requiere acción). Una vez que uses este rasgo, no podrás volver a hacerlo hasta que termines un descanso largo, a menos que gastes 6 puntos de hechicería (no requiere acción) para recuperar su uso.\n\nMovimiento incorpóreo. Puedes moverte a través de criaturas y objetos como si fueran terreno difícil, pero sufres 1d10 de daño de fuerza si terminas tu turno dentro de una criatura o un objeto.\n\nResiliencia sombría. Tienes resistencia a todo el daño excepto al de fuerza y al radiante."],
    ],
  },
  {
    slug: "patron-no-muerto",
    name: L("Patrón no muerto", "Undead Patron"),
    classSlug: "brujo",
    className: L("Brujo", "Warlock"),
    description: L(
      "Desafía a la muerte a cambio de un poder profano.\n\nHas hecho un pacto con una criatura que desafía el ciclo de la vida y la muerte: un poderoso liche, un vampiro u otra entidad de la no muerte. Al haber sido mortales en otro tiempo, estos antiguos patrones conocen de primera mano los caminos de la ambición y las rutas que atraviesan las puertas de la muerte. Comparten con avidez este conocimiento profano y otros secretos con quienes cumplen su voluntad entre los vivos.",
      "Defy Death for Profane Power",
    ),
    features: [
      [3, "Forma del terror", "Form of Dread",
        "Como acción adicional, te transformas en un avatar del espantoso poder de tu patrón y obtienes los beneficios siguientes durante 1 minuto, hasta que tengas el estado de incapacitado o hasta que pongas fin a la forma (no requiere acción). Puedes transformarte tantas veces como tu modificador por Carisma (mínimo una vez) y recuperas todos los usos gastados cuando terminas un descanso largo.\n\nRemedo de vida. Obtienes tantos puntos de golpe temporales como 1d10 + tu nivel de brujo.\n\nForma intrépida. Tienes inmunidad al estado de asustado. Si estás asustado cuando te transformas, el estado termina de inmediato para ti.\n\nAvatar pavoroso. Una vez por turno, cuando impactes a una criatura con una tirada de ataque, puedes obligarla a hacer una tirada de salvación de Sabiduría contra tu CD de salvación de conjuros. Si la falla, el objetivo tiene el estado de asustado hasta el final de tu siguiente turno."],
      [3, "Conjuros de no muerto", "Undead Spells",
        "La magia de tu patrón garantiza que siempre tengas ciertos conjuros listos; cuando alcances un nivel de brujo indicado en la tabla «Conjuros de no muerto», a partir de entonces siempre tendrás preparados los conjuros que aparecen en ella.\n\n• Nivel 3: Perdición, Sordera/ceguera, Fuerza fantasmal, Rayo nauseabundo\n• Nivel 5: Hablar con los muertos, Invocar muerto viviente\n• Nivel 7: Invisibilidad mejorada, Asesino fantasmal\n• Nivel 9: Caparazón antivida, Nube aniquiladora"],
      [6, "Tocado por la tumba", "Grave Touched",
        "Los poderes de tu patrón tienen un profundo efecto sobre tu cuerpo y tu magia, lo que te otorga los siguientes beneficios.\n\nNecrosis arcana. El daño necrótico de tus ataques, conjuros de brujo y rasgos de brujo ignora la resistencia al daño necrótico. Una vez por turno, cuando lances un conjuro que cause daño, puedes cambiar el tipo de daño de ese conjuro a necrótico.\n\nNecrosis pavorosa. Cuando impactes a una criatura con una tirada de ataque y causes daño necrótico mientras usas tu Forma del terror, puedes tirar un dado de daño adicional al determinar el daño necrótico que sufre el objetivo. Solo puedes usar este beneficio una vez por turno.\n\nResistencia de no muerto. No ganas niveles de cansancio por deshidratación, desnutrición ni asfixia. Además, no necesitas dormir y la magia no puede dormirte."],
      [10, "Cáscara necrótica", "Necrotic Husk",
        "Tu conexión con la no muerte satura tu cuerpo. Obtienes los siguientes beneficios.\n\nResiliencia necrótica. Tienes resistencia al daño necrótico. Mientras usas tu Forma del terror, tienes inmunidad al daño necrótico.\n\nResucitación impía. Si caes a 0 puntos de golpe sin morir en el acto, puedes hacer que tu cuerpo estalle con energía mortal. Cada criatura que elijas en una emanación de 9 m que se origine en ti hace una tirada de salvación de Constitución contra tu CD de salvación de conjuros y sufre tanto daño necrótico como 2d10 + tu modificador por Carisma si la falla, o la mitad si la supera. Después, tus puntos de golpe pasan a ser el doble de tu nivel de brujo y ganas 1 nivel de cansancio.\n\nUna vez que uses este beneficio, no podrás volver a hacerlo hasta que termines un descanso corto o largo."],
      [14, "Terror superior", "Superior Dread",
        "Tu Forma del terror mejora y te otorga los beneficios siguientes mientras la usas.\n\nResistencia pavorosa. Tienes resistencia al daño contundente, cortante y perforante.\n\nVuelo fantasmal. Tienes una velocidad volando igual a tu velocidad y puedes levitar. Puedes moverte a través de criaturas y objetos como si fueran terreno difícil, pero sufres 1d10 de daño de fuerza si terminas tu turno dentro de una criatura o un objeto.\n\nLanzamiento profano. Siempre que lances un conjuro de brujo de la escuela de conjuración o de nigromancia, lo lanzas sin componentes verbales, somáticos ni materiales, salvo los componentes materiales que sean costosos o se consuman."],
    ],
  },
];

// ─── Backgrounds ─────────────────────────────────────────────────────────────

const backgrounds = [
  {
    slug: "atormentado",
    name: L("Atormentado", "Haunted One"),
    abilityScores: L("Constitución, Sabiduría, Carisma", "Constitution, Wisdom, Charisma"),
    feat: L("Superviviente o un don oscuro a tu elección (ver «Dotes»)", "Survivor or a Dark Gift feat of your choice"),
    skillProficiencies: L("Conocimiento arcano y Supervivencia", "Arcana and Survival"),
    toolProficiencies: L("Elige un tipo de juego", "Choose one kind of Gaming Set"),
    equipment: L(
      "Elige A o B: (A) juego (el mismo que arriba), palanca, agua bendita (1 frasco), espejo, aceite (2 frascos), silbato de señales, yesquero, ropas de viaje, 5 antorchas, cantimplora y 14 po; o (B) 50 po",
      "Choose A or B: (A) Gaming Set (same as above), Crowbar, Holy Water (1 flask), Mirror, Oil (2 flasks), Signal Whistle, Tinderbox, Traveler's Clothes, 5 Torches, Waterskin, and 14 GP; or (B) 50 GP",
    ),
    description: L(
      "Te atormentan los sucesos de tu pasado. Ya fuera un único incidente terrible o una acumulación de momentos dolorosos, cargas con el peso inquebrantable de lo que te ocurrió. Has intentado enterrarlo y huir de ello, sin éxito; no se puede matar con una espada ni desterrar con magia. Aun así, sigues adelante.",
      "You are haunted by the events of your past. Whether it was a lone terrible incident or an accumulation of painful moments, you bear the unshakable weight of what happened to you. You've tried to bury it and run away from it, to no avail; it can't be slain with a sword or banished via magic. Nevertheless, you persist.",
    ),
  },
  {
    slug: "investigador",
    name: L("Investigador", "Investigator"),
    abilityScores: L("Inteligencia, Sabiduría, Carisma", "Intelligence, Wisdom, Charisma"),
    feat: L("Ojo avizor o un don oscuro a tu elección (ver «Dotes»)", "Sharp Eye or a Dark Gift feat of your choice"),
    skillProficiencies: L("Perspicacia e Investigación", "Insight and Investigation"),
    toolProficiencies: L("Útiles para disfrazarse", "Disguise Kit"),
    equipment: L(
      "Elige A o B: (A) útiles para disfrazarse, grilletes, pala, ropas de viaje, 3 viales y 16 po; o (B) 50 po",
      "Choose A or B: (A) Disguise Kit, Manacles, Shovel, Traveler's Clothes, 3 Vials, and 16 GP; or (B) 50 GP",
    ),
    description: L(
      "Buscas la verdad sin descanso. Quizá presenciaste algo extraordinario o terrible y ahora deseas desentrañar su misterio, o puede que te mueva un sentido universal de la justicia y la honestidad. Ya sean crímenes locales o conspiraciones sobrenaturales los casos en los que te ves envuelto, te impulsa el deseo de revelar lo que otros mantendrían oculto.",
      "You relentlessly seek the truth. Perhaps you witnessed something remarkable or terrible and now desire to unravel its mystery, or maybe you're motivated by universal justice and honesty. Whether the cases you're embroiled in are local crimes or eldritch conspiracies, you're driven to reveal what others would keep hidden.",
    ),
  },
  {
    slug: "errante-de-las-brumas",
    name: L("Errante de las Brumas", "Mist Wanderer"),
    abilityScores: L("Destreza, Constitución, Sabiduría", "Dexterity, Constitution, Wisdom"),
    feat: L("Un don oscuro a tu elección (ver «Dotes»; se recomienda Caminante de las Brumas)", "A Dark Gift feat of your choice (Mist Walker is recommended)"),
    skillProficiencies: L("Supervivencia y Sigilo", "Survival and Stealth"),
    toolProficiencies: L("Elige un tipo de herramientas de artesano", "Choose one kind of Artisan's Tools"),
    equipment: L(
      "Elige A o B: (A) herramientas de artesano (las mismas que arriba), lámpara, aceite (5 frascos), saquito, cuerda, yesquero, ropas de viaje y 30 po; o (B) 50 po",
      "Choose A or B: (A) Artisan's Tools (same as above), Lamp, Oil (5 flasks), Pouch, Rope, Tinderbox, Traveler's Clothes, and 30 GP; or (B) 50 GP",
    ),
    description: L(
      "Hubo un tiempo en que conocías tu hogar. Pero un día, las Brumas se alzaron y te arrastraron a un Dominio del Terror. Desde entonces vagas de un dominio a otro, desafiando a las volubles Brumas mientras buscas el camino de vuelta a casa. El tiempo que has pasado en estos reinos malditos te ha cambiado, pero encuentras consuelo en las comunidades de otros errantes que hay por todas las Brumas.",
      "You once knew your home. But one day, the Mists rose and drew you into a Domain of Dread. Ever since, you have wandered between domains, braving the mercurial Mists as you search for a way home. Your time in these cursed realms has changed you, yet you find solace in communities of fellow wanderers throughout the Mists.",
    ),
  },
  {
    slug: "medium-espiritista",
    name: L("Médium espiritista", "Spirit Medium"),
    abilityScores: L("Constitución, Inteligencia, Sabiduría", "Constitution, Intelligence, Wisdom"),
    feat: L("Un don oscuro a tu elección (ver «Dotes»; se recomienda Susurros reunidos)", "A Dark Gift feat of your choice (Gathered Whispers is recommended)"),
    skillProficiencies: L("Perspicacia y Religión", "Insight and Religion"),
    toolProficiencies: L("Elige un tipo de juego", "Choose one kind of Gaming Set"),
    equipment: L(
      "Elige A o B: (A) daga, juego (el mismo que arriba), cesta, campana, 8 velas, tinta, pluma, papel (5 hojas), yesquero, ropas de viaje y 32 po; o (B) 50 po",
      "Choose A or B: (A) Dagger, Gaming Set (same as above), Basket, Bell, 8 Candles, Ink, Ink Pen, Paper (5 sheets), Tinderbox, Traveler's Clothes, and 32 GP; or (B) 50 GP",
    ),
    description: L(
      "Gracias a rituales extraños y encuentros fatídicos, has descubierto que tienes una conexión única con los espíritus de los muertos y los condenados. Tu cuerpo es un conducto para esos espíritus, que te otorgan una percepción presciente del más allá. Pero sus intenciones no siempre son inocentes, y sus dones tienen un precio inquietante.",
      "Through strange rituals and fateful encounters, you've discovered that you bear a unique connection to the spirits of the dead and damned. Your body is a conduit for such spirits, granting you prescient insight from beyond. But these spirits' intentions aren't always innocent, and their gifts come at a haunting cost.",
    ),
  },
];

// ─── Species ─────────────────────────────────────────────────────────────────

const SIZE_MS = L(
  "Mediano (entre 1,2 y 2,1 m de altura) o Pequeño (entre 0,6 y 1,2 m de altura), a elegir al escoger esta especie",
  "Medium (about 4–7 feet tall) or Small (about 2–4 feet tall), chosen when you select this species",
);

const species = [
  {
    slug: "dhampir",
    name: L("Dhampir", "Dhampir"),
    creatureType: L("Humanoide", "Humanoid"),
    size: SIZE_MS,
    speed: L("10,5 m", "35 feet"),
    description: L(
      "Los dhampirs son personas vivas que poseen proezas vampíricas, pero están malditas con un hambre macabra. La mayoría ansía sangre, aunque algunos se alimentan de sueños, de energía vital u otras fuentes vitales. Los dhampirs deben decidir si luchan por controlar su hambre o ceden a sus impulsos depredadores.\n\nAlgunos dhampirs descienden de un vampiro poderoso, mientras que otros se transformaron parcialmente tras el mordisco de un vampiro. Los pactos macabros y las influencias nigrománticas también pueden dar lugar a dhampirs.",
      "Dhampirs are living people who possess vampiric prowess but are cursed with macabre hunger.",
    ),
    traits: [
      ["Visión en la oscuridad", "Darkvision", "Tienes visión en la oscuridad con un alcance de 18 m."],
      ["Trepar cual arácnido", "Spider Climb", "Tienes una velocidad trepando igual a tu velocidad. Cuando alcances el nivel 3 de personaje, puedes moverte hacia arriba, hacia abajo y a lo largo de superficies verticales y por los techos, dejando las manos libres."],
      ["Rastro de no muerte", "Trace of Undeath", "Tienes resistencia al daño necrótico."],
      ["Mordisco vampírico", "Vampiric Bite", "Cuando uses tu ataque sin armas y causes daño, puedes elegir morder con tus colmillos. Causas tanto daño perforante como 1d4 + tu modificador por Constitución en lugar del daño normal de un ataque sin armas.\n\nAdemás, cuando causes este daño a una criatura que no sea un autómata ni un muerto viviente, puedes potenciarte de una de las siguientes formas:\n\n• Drenar. Recuperas tantos puntos de golpe como el daño perforante causado.\n• Fortalecer. Obtienes un bonificador a la siguiente prueba de característica o tirada de ataque que hagas en el siguiente minuto; el bonificador es igual al daño perforante causado.\n\nPuedes potenciarte con este rasgo tantas veces como tu bonificador por competencia y recuperas todos los usos gastados cuando terminas un descanso largo."],
    ],
  },
  {
    slug: "sangre-bruja",
    name: L("Sangre bruja", "Hexblood"),
    creatureType: L("Feérico", "Fey"),
    size: SIZE_MS,
    speed: L("9 m", "30 feet"),
    description: L(
      "Los sangre bruja son individuos imbuidos de magia feérica como resultado de una energía sobrenatural o de una brujería misteriosa. Muchos se transforman en estos seres tras cerrar un trato con una saga poderosa, pero otras fuerzas extrañas también pueden provocar el nacimiento de un sangre bruja. Su extraño poder feérico se manifiesta como una clarividencia inquietante y una magia seductora.",
      "Hexbloods are individuals infused with fey magic as a result of eldritch energy or mysterious witchcraft.",
    ),
    traits: [
      ["Visión en la oscuridad", "Darkvision", "Tienes visión en la oscuridad con un alcance de 18 m."],
      ["Prenda inquietante", "Eerie Token", "Como acción adicional, puedes crear una prenda mágica arrancándote sin daño un mechón de pelo, desprendiéndote una uña o mediante algún otro método. Mientras la prenda exista, obtienes los siguientes beneficios:\n\n• Mensaje a distancia. Como acción de magia, puedes enviar un mensaje telepático de 25 palabras o menos a una criatura que sostenga o lleve encima la prenda, siempre que estés a 15 km o menos de ella.\n• Visión remota. Si estás a 15 km o menos de la prenda, puedes llevar a cabo una acción de magia para extender tus sentidos a través de ella durante 1 minuto, hasta que tengas el estado de incapacitado o hasta que pongas fin a este estado (no requiere acción). Durante ese tiempo, puedes ver y oír desde la prenda como si estuvieras donde se encuentra. Cuando este estado termina, la prenda se destruye sin causar daño.\n\nA menos que se destruya antes, la prenda dura hasta que terminas un descanso largo. Una vez que crees una prenda con este rasgo, no podrás volver a hacerlo hasta que termines un descanso largo."],
      ["Magia de maleficio", "Hex Magic", "Siempre tienes preparados los conjuros Disfrazarse y Maleficio. Puedes lanzar cada uno de ellos una vez sin espacio de conjuro y recuperas la capacidad de lanzarlos así cuando terminas un descanso largo. También puedes lanzarlos usando cualquier espacio de conjuro que tengas del nivel adecuado. Inteligencia, Sabiduría o Carisma es tu aptitud mágica para los conjuros que lances con este rasgo (elige la característica al escoger esta especie)."],
    ],
  },
  {
    slug: "lupino",
    name: L("Lupino", "Lupin"),
    creatureType: L("Humanoide", "Humanoid"),
    size: SIZE_MS,
    speed: L("9 m", "30 feet"),
    description: L(
      "Con su pelaje erizado y sus hocicos gruñentes, los lupinos proyectan sombras imponentes en las Brumas. Suelen surgir de encuentros con hombres lobo en los que la maldición de la licantropía no llegó a arraigar del todo. A diferencia de los verdaderos hombres lobo, los lupinos no pueden alternar entre la forma de lobo y la humanoide, sino que están atrapados en una transformación híbrida. Esta fisiología lobuna y maldita les otorga una fuerza bestial, unos instintos aguzados y un aullido que infunde pavor.",
      "With their bristling fur and snarling muzzles, lupins cast imposing shadows in the Mists.",
    ),
    traits: [
      ["Visión en la oscuridad", "Darkvision", "Tienes visión en la oscuridad con un alcance de 18 m."],
      ["Abalanzamiento feroz", "Feral Pounce", "Tus ataques sin armas causan daño cortante en lugar de contundente. Además, cuando impactes a una criatura con un ataque sin armas como parte de la acción de Atacar en tu turno, puedes usar a la vez las opciones de Daño y de Empujar. Solo puedes usar este beneficio una vez por turno."],
      ["Aullido", "Howl", "Como acción adicional, lanzas un aullido sobrenatural. Cada criatura que elijas a 4,5 m o menos de ti debe superar una tirada de salvación de Sabiduría (CD 8 + tu modificador por Constitución + tu bonificador por competencia) o tendrá desventaja en las tiradas de ataque y de salvación hasta el comienzo de tu siguiente turno.\n\nPuedes usar este rasgo tantas veces como tu bonificador por competencia y recuperas todos los usos gastados cuando terminas un descanso largo."],
      ["Instintos de hombre lobo", "Werewolf Instincts", "Tienes competencia en la habilidad Percepción, Sigilo o Supervivencia."],
    ],
  },
  {
    slug: "renacido",
    name: L("Renacido", "Reborn"),
    creatureType: L("Humanoide", "Humanoid"),
    size: SIZE_MS,
    speed: L("9 m", "30 feet"),
    description: L(
      "Los renacidos son individuos que murieron y, aun así, de forma inexplicable siguen viviendo. Algunos muestran las cicatrices de su final fatal: su carne cenicienta o sus venas sin sangre dejan claro que han escapado de la muerte. Otros son maravillas de la magia o de la ciencia, cosidos a partir de seres distintos o con mentes misteriosas en cuerpos fabricados. Sea cual sea su origen, los renacidos conocen una nueva vida y buscan experiencias y respuestas propias.",
      "Reborn are individuals who have died yet inexplicably still live.",
    ),
    traits: [
      ["Escapado de la muerte", "Escaped Death", "Tienes ventaja en las tiradas de salvación contra muerte."],
      ["Imperecedero", "Everlasting", "No ganas niveles de cansancio por deshidratación, desnutrición ni asfixia. No necesitas dormir y la magia no puede dormirte. Puedes terminar un descanso largo en 4 horas si pasas esas horas en un estado inactivo e inmóvil, durante el cual permaneces consciente."],
      ["Conocimiento de una vida pasada", "Knowledge from a Past Life", "Obtienes competencia en una habilidad a tu elección.\n\nAdemás, puedes asomarte temporalmente al pasado para que te ayude en el presente. Cuando falles una prueba de característica, puedes tirar 1d6 y sumar el resultado al d20, lo que podría convertir el fallo en un éxito. Puedes hacerlo tantas veces como tu bonificador por competencia y recuperas todos los usos gastados cuando terminas un descanso largo."],
      ["Resistencia extraña", "Strange Endurance", "Tienes resistencia a uno de los siguientes tipos de daño a tu elección: frío, necrótico o veneno."],
    ],
  },
];

// ─── Feats ───────────────────────────────────────────────────────────────────

const ORIGIN = L("Origen", "Origin");
const DARK = L("Don oscuro", "Dark Gift");
const DARK_PRE = L("Campaña de Ravenloft", "Ravenloft Campaign");
const DARK_INTRO =
  "Los Poderes Oscuros influyen en muchos de los que luchan atrapados en sus garras, y tientan tanto a inocentes como a ambiciosos con promesas susurradas. Estos pactos siniestros llegan en sueños o en visiones misteriosas. Sus términos siempre son claros y sus precios, terribles. Con el permiso del DM, siempre que fueras a obtener una dote de la categoría Origen, puedes obtener en su lugar una dote de don oscuro.";

const feats = [
  {
    slug: "ojo-avizor", name: L("Ojo avizor", "Sharp Eye"), category: ORIGIN,
    description: "Cuando lleves a cabo la acción de Buscar o de Estudiar, puedes darte ventaja en cualquier prueba de característica que hagas como parte de esa acción. Puedes usar este rasgo tantas veces como tu bonificador por competencia y recuperas todos los usos gastados cuando terminas un descanso largo. Si la prueba falla, el uso de este rasgo no se gasta.",
  },
  {
    slug: "superviviente", name: L("Superviviente", "Survivor"), category: ORIGIN,
    description: "Obtienes los siguientes beneficios.\n\nHipervigilancia. Siempre que tires iniciativa, puedes repetir la tirada del d20 si sacas un 9 o menos. Debes usar el nuevo resultado.\n\nTemple. Cuando falles una tirada de salvación para evitar o poner fin al estado de hechizado o de asustado, puedes llevar a cabo una reacción para sumar un bonificador a la tirada, lo que podría hacer que la superes. El bonificador es igual a tu bonificador por competencia.\n\nUna vez que lleves a cabo esta reacción, no podrás volver a hacerlo hasta que termines un descanso largo.",
  },
  {
    slug: "anatomia-aberrante", name: L("Anatomía aberrante", "Aberrant Anatomy"), category: DARK,
    description: "La exposición a horrores alienígenas como los del Reino Lejano ha deformado tu cuerpo de manera sobrenatural. Obtienes los siguientes rasgos.\n\nSin aliento. Puedes contener la respiración durante 1 hora.\n\nPercepción extrasensorial. Tienes competencia en la habilidad Percepción si no la tenías. También obtienes pericia en esa habilidad.\n\nAdemás, tienes visión ciega con un alcance de 4,5 m.\n\nCarne retorcida. Justo después de hacer una prueba con d20 y sacar un 1 en el d20, la influencia aberrante que infecta tu cuerpo estalla y se apodera de tu carne. Haz una tirada de salvación de Constitución (CD 13 + tu bonificador por competencia). Si la fallas, tienes el estado de aturdido hasta el final de tu siguiente turno.",
  },
  {
    slug: "alma-resonante", name: L("Alma resonante", "Echoing Soul"), category: DARK,
    description: "Experimentas ecos de una vida pasada o alternativa. Obtienes los siguientes rasgos.\n\nDestreza canalizada. Tienes competencia en dos habilidades a tu elección.\n\nAdemás, elige una habilidad en la que tengas competencia. Obtienes pericia en ella. Siempre que termines un descanso largo, puedes cambiar la habilidad elegida para este beneficio.\n\nLenguas innatas. Conoces un idioma adicional a tu elección de las tablas de idiomas del Manual del Jugador.\n\nEcos intrusivos. Justo después de hacer una prueba con d20 y sacar un 1 en el d20, los recuerdos y las sensaciones de la otra vida de tu alma amenazan con dominarte. Haz una tirada de salvación de Constitución (CD 13 + tu bonificador por competencia). Si la fallas, tienes el estado de incapacitado hasta el final de tu siguiente turno. Mientras estés incapacitado de este modo, tu velocidad se reduce a la mitad.",
  },
  {
    slug: "susurros-reunidos", name: L("Susurros reunidos", "Gathered Whispers"), category: DARK,
    description: "Te atormenta una cacofonía de espíritus susurrantes que solo tú puedes oír. Obtienes los siguientes rasgos.\n\nSusurros espirituales. Aprendes el conjuro Mensaje y puedes lanzarlo sin componentes materiales. Además, siempre tienes preparado el conjuro Augurio. Puedes lanzarlo sin espacio de conjuro ni componentes, y debes terminar un descanso largo antes de poder volver a lanzarlo así. También puedes lanzarlo usando cualquier espacio de conjuro que tengas.\n\nInteligencia, Sabiduría o Carisma es tu aptitud mágica para este beneficio (elígela al escoger esta dote).\n\nAlarido sobrenatural. Cuando recibas el impacto de una tirada de ataque, puedes llevar a cabo una reacción para canalizar a tus espíritus en un alarido protector de otro mundo. Puedes sumar tu bonificador por competencia a tu CA contra ese ataque, lo que podría hacer que falle. Puedes usar este beneficio tantas veces como tu bonificador por competencia y recuperas todos los usos gastados cuando terminas un descanso largo.\n\nVoces del más allá. Justo después de hacer una prueba con d20 y sacar un 1 en el d20, las voces que te atormentan alcanzan un volumen espantoso. Haz una tirada de salvación de Sabiduría (CD 13 + tu bonificador por competencia). Si la fallas, tienes el estado de ensordecido hasta el final de tu siguiente turno. Mientras estés ensordecido, tienes desventaja en las pruebas de característica y en las tiradas de ataque.",
  },
  {
    slug: "sombra-viviente", name: L("Sombra viviente", "Living Shadow"), category: DARK,
    description: "La sombra que proyectas está animada y siempre presente; a veces incluso actúa según su propia voluntad. Obtienes los siguientes rasgos.\n\nSombra aferradora. Aprendes el conjuro Mano de mago y puedes lanzarlo sin componentes. Inteligencia, Sabiduría o Carisma es tu aptitud mágica para este conjuro (elígela al escoger esta dote).\n\nGolpe alargado. Cuando hagas una tirada de ataque cuerpo a cuerpo como parte de la acción de Atacar o de Magia en tu turno, puedes aumentar tu alcance para ese ataque en 3 m, ya que tu sombra se estira para ayudarte. Puedes usar este rasgo tantas veces como tu bonificador por competencia y recuperas todos los usos gastados cuando terminas un descanso largo.\n\nVoluntad ominosa. Justo después de hacer una prueba con d20 y sacar un 1 en el d20, tu sombra intenta imponer su voluntad. Haz una tirada de salvación de Sabiduría (CD 13 + tu bonificador por competencia). Si la fallas, tienes el estado de incapacitado hasta el comienzo de tu siguiente turno, momento en el que debes tirar en la tabla «Voluntad de la sombra» para determinar qué haces durante ese turno.\n\nTabla «Voluntad de la sombra» (1d8):\n\n• 1 — No llevas a cabo ninguna acción ni acción adicional, y usas todo tu movimiento para desplazarte. Tira 1d4 para la dirección: 1, norte; 2, este; 3, sur; 4, oeste.\n• 2-6 — No te mueves ni llevas a cabo una acción adicional, y realizas la acción de Atacar para hacer un ataque cuerpo a cuerpo contra una criatura aleatoria a tu alcance. Si no hay ninguna a tu alcance, no llevas a cabo ninguna acción.\n• 7-8 — Tienes el estado de derribado y tu turno termina.",
  },
  {
    slug: "caminante-de-las-brumas", name: L("Caminante de las Brumas", "Mist Walker"), category: DARK,
    description: "Sabes cómo escabullirte de las garras de las Brumas, pero esta libertad tiene un precio: si permaneces demasiado tiempo en una zona, las Brumas te encuentran y te drenan la fuerza vital. Obtienes los siguientes rasgos.\n\nViajero de dominios. Cuando entres en las Brumas con la intención de llegar a un dominio concreto, se te considera en posesión de un talismán de las Brumas vinculado a ese dominio. Para usar este rasgo, debes saber el nombre del dominio que has elegido como destino, pero no necesitas haber visitado antes esa tierra. Este rasgo no te permite atravesar las fronteras de un dominio cerradas por la voluntad de un señor oscuro.\n\nPaso brumoso. Cuando sufras daño o falles una tirada de salvación para evitar o poner fin al estado de agarrado o de apresado, puedes llevar a cabo una reacción y teletransportarte hasta 4,5 m a un espacio sin ocupar que puedas ver. Puedes usar este rasgo tantas veces como tu bonificador por competencia y recuperas todos los usos gastados cuando terminas un descanso largo.\n\nRaíces envenenadas. Cuando terminas un descanso largo, el mundo que te rodea en un radio de 15 km se convierte en un sumidero que absorbe tu vitalidad. Siempre que termines un descanso corto en esa zona, haz una tirada de salvación de Constitución (CD 13 + tu bonificador por competencia). Si la fallas, no obtienes ningún beneficio por terminar ese descanso.",
  },
  {
    slug: "segunda-piel", name: L("Segunda piel", "Second Skin"), category: DARK,
    description: "Hay otro lado de ti que la mayoría de la gente nunca ve: una bestia, un vengador aterrador o una pesadilla andante. Obtienes los siguientes rasgos.\n\nForma alternativa. Siempre tienes preparado el conjuro Alterar el propio aspecto. Puedes lanzarlo sin espacio de conjuro ni componentes, y debes terminar un descanso largo antes de poder volver a lanzarlo así. También puedes lanzarlo usando los espacios de conjuro que tengas del nivel adecuado. Inteligencia, Sabiduría o Carisma es tu aptitud mágica para este conjuro (elígela al escoger esta dote).\n\nCuando lances Alterar el propio aspecto sin espacio de conjuro gracias a este rasgo, no requiere concentración.\n\nCambio involuntario. Ciertas circunstancias pueden desencadenar tu transformación de forma involuntaria. Al escoger esta dote, tira en la tabla «Catalizador del cambio» para determinar qué la desencadena.\n\nTras experimentar el catalizador, al comienzo de tu siguiente turno haz una tirada de salvación de Carisma (CD 13 + tu bonificador por competencia). Si la fallas, usas de inmediato Forma alternativa para lanzar Alterar el propio aspecto sin espacio de conjuro. Si ya has gastado el uso de ese rasgo, en su lugar tienes el estado de aturdido hasta el comienzo de tu siguiente turno.\n\nTabla «Catalizador del cambio» (1d6):\n\n• 1 — Ver una fase concreta de la luna\n• 2 — Oler el aroma de un tipo concreto de flor\n• 3 — Oír el tañido de las campanas de un templo\n• 4 — Oír una melodía concreta\n• 5 — Tocar plata pura con la piel desnuda\n• 6 — Ver a alguien que se parece a una persona concreta",
  },
  {
    slug: "ser-simbiotico", name: L("Ser simbiótico", "Symbiotic Being"), category: DARK,
    description: "Un segundo ser habita en tu cuerpo, te ofrece conocimiento y ayuda mientras persigue sus propios fines. Obtienes los siguientes rasgos.\n\nExistencia entrelazada. El simbionte no puede ser elegido como objetivo. Si mueres, tu simbionte también muere. Si vuelves a la vida, tu simbionte también revive.\n\nSegunda mente. Obtienes competencia en una de las siguientes habilidades: Conocimiento arcano, Engaño, Historia, Intimidación, Perspicacia, Investigación, Naturaleza, Religión, Percepción o Persuasión. También conoces un idioma adicional a tu elección de las tablas de idiomas del Manual del Jugador.\n\nSimbiosis sostenida. Cuando falles una tirada de salvación, puedes llevar a cabo una reacción y gastar uno de tus dados de golpe. Tira el dado y suma el resultado a la tirada de salvación, lo que podría convertir el fallo en un éxito. Puedes usar este rasgo tantas veces como tu bonificador por competencia y recuperas todos los usos gastados cuando terminas un descanso largo.\n\nAgenda simbiótica. Justo después de hacer una prueba con d20 y sacar un 1 en el d20, tu simbionte intenta tomar el control. Haz una tirada de salvación de Carisma (CD 13 + tu bonificador por competencia). Si la fallas, tienes el estado de hechizado durante 1d12 horas. Mientras estés hechizado, debes intentar seguir las órdenes del simbionte y favorecer sus objetivos, según determine el DM. Siempre que sufras daño, puedes repetir la tirada de salvación y poner fin al efecto si la superas.\n\nA discreción del DM, puede que tengas que hacer esta tirada de salvación siempre que actúes en contra de los intereses del simbionte.",
  },
  {
    slug: "toque-de-la-muerte", name: L("Toque de la muerte", "Touch of Death"), category: DARK,
    description: "Un poder mortal reside en tu interior y estalla a la menor provocación. Obtienes los siguientes rasgos.\n\nToque mortal. Aprendes el conjuro Toque helado y puedes lanzarlo sin componentes. El daño necrótico que causes con este conjuro ignora la resistencia. Inteligencia, Sabiduría o Carisma es tu aptitud mágica para este conjuro (elígela al escoger esta dote).\n\nAtracción de la tumba. Tienes desventaja en las tiradas de salvación contra muerte.",
  },
  {
    slug: "observadores", name: L("Observadores", "Watchers"), category: DARK,
    description: "Algo antinatural te vigila siempre, adoptando la forma de alimañas que corretean y otras criaturas inquietantes. Obtienes los siguientes rasgos.\n\nOjos prestados. Siempre tienes preparados los conjuros Sentidos de la bestia y Hablar con los animales. Puedes lanzar cada uno de ellos sin espacio de conjuro, y debes terminar un descanso largo antes de poder volver a lanzarlo así. También puedes lanzarlos usando los espacios de conjuro que tengas del nivel adecuado.\n\nSospecha aguzada. Siempre que lleves a cabo la acción de Buscar, puedes tirar 1d4 y sumar el resultado a cualquier prueba de característica que hagas como parte de esa acción.\n\nObservadores incesantes. Tienes desventaja en las tiradas de salvación contra el conjuro Escudriñar.\n\nAdemás, justo después de hacer una prueba con d20 y sacar un 1 en el d20, la paranoia amenaza con dominarte. Haz una tirada de salvación de Sabiduría (CD 13 + tu bonificador por competencia). Si la fallas, tienes desventaja en las pruebas con d20 durante 1 minuto. Puedes repetir la tirada al final de cada uno de tus turnos y poner fin al efecto si la superas.",
  },
];

// ─── Write ───────────────────────────────────────────────────────────────────

const root = path.resolve(import.meta.dirname, "../..");
const content = (...p) => path.join(root, "content", ...p);
const readJson = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const writeJson = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2) + "\n");

for (const sc of subclasses) {
  writeJson(content("subclasses", `${sc.slug}.json`), {
    id: `subclass-${sc.slug}`,
    slug: sc.slug,
    name: sc.name,
    classSlug: sc.classSlug,
    className: sc.className,
    description: sc.description,
    features: sc.features.map(([level, es, en, desc]) => ({ level, name: L(es, en), description: L(desc) })),
    source: SRC,
  });
}

function merge(file, items) {
  const list = readJson(content(file)).filter((x) => x.source !== SRC);
  writeJson(content(file), [...list, ...items]);
}

merge("backgrounds.json", backgrounds.map((b) => ({ id: `bg-${b.slug}`, ...b, source: SRC })));

merge(
  "species.json",
  species.map((s) => ({
    id: `species-${s.slug}`,
    slug: s.slug,
    name: s.name,
    creatureType: s.creatureType,
    size: s.size,
    speed: s.speed,
    description: s.description,
    traits: s.traits.map(([es, en, desc]) => ({ name: L(es, en), description: L(desc) })),
    source: SRC,
  })),
);

merge(
  "feats.json",
  feats.map((f) => ({
    id: `feat-${f.slug}`,
    slug: f.slug,
    name: f.name,
    category: f.category,
    ...(f.category === DARK ? { prerequisite: DARK_PRE } : {}),
    description: L(f.category === DARK ? `${DARK_INTRO}\n\n${f.description}` : f.description),
    source: SRC,
  })),
);

console.log(
  `Ravenloft cap. 1: ${subclasses.length} subclases, ${backgrounds.length} trasfondos, ${species.length} especies, ${feats.length} dotes`,
);
