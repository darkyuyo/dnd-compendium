import { M } from "./_helpers.mjs";

const EMISSARIES =
  "Hábitat: cualquiera. Tesoro: cualquiera.\n\nColonizadores alienígenas colosales y cambiaformas. Los emisarios engendro estelar son los dedos de reinos alienígenas, apéndices que inclinan la balanza de la realidad hacia el terror. Precedidos por fenómenos astrológicos ominosos, estos invasores voraces preparan los mundos para sus amos inimaginables. Con sus dos formas maleables, los emisarios socavan la percepción del orden, la confianza y la realidad a escala global, y preparan los mundos para revelaciones que destrozan la cordura y apocalipsis en cascada.\n\nEl emisario menor es la forma menor del emisario, que le permite aparecer como otra criatura: personas, animales u otros seres, cuanto más anodinos mejor. Si se revela y se derrota su forma verdadera, su forma mayor aparece y busca venganza momentos o días después.\n\nEl emisario mayor es una abominación destructiva: una amalgama masiva de carne violenta compuesta por la carne y las voces de todas las formas que el emisario ha imitado. Solo cuando esta forma mayor es destruida queda derrotado el emisario.\n\nGuaridas de los emisarios. La guarida de un emisario adopta rasgos corporales macabros: una atalaya en ruinas puede convertirse en una aguja de carne palpitante, o un pozo de mina abandonado en un laberinto de entrañas musculosas y pegajosas. La región que contiene la guarida queda retorcida por su presencia y genera los siguientes efectos:\n\n• Transformación cósmica. Cuando una criatura de la guarida adopta su forma verdadera, las criaturas que estén en una emanación de 3 m que se origine en ella sufren 10 (3d6) de daño de fuerza.\n• Topografía aterradora. El terreno de la guarida se convierte en una parodia de carne con rasgos inquietantes como venas gruesas, lenguas colgantes y orificios palpitantes. Las criaturas que elija el emisario a 1,5 km o menos de la guarida tienen desventaja en las tiradas de salvación para evitar o poner fin al estado de asustado mientras estén en esa zona.\n\nSi el emisario muere o traslada su guarida a otro lugar, estos efectos terminan de inmediato.";
const LEG = ["Usos de acciones legendarias: 3 (4 en la guarida)|Legendary Action Uses: 3 (4 in Lair)", "Justo después del turno de otra criatura, el emisario puede gastar un uso para llevar a cabo una de las siguientes acciones. Recupera todos los usos gastados al comienzo de cada uno de sus turnos."];
const LR = ["Resistencia legendaria (3/día, o 4/día en la guarida)|Legendary Resistance (3/Day, or 4/Day in Lair)", "Si el emisario falla una tirada de salvación, puede decidir superarla."];
const LASH = ["Latigazo teletransportado|Teleporting Lash", "El emisario se teletransporta hasta 9 m a un espacio sin ocupar que pueda ver y realiza un ataque de Fauces fustigantes."];

export default [
  M({
    slug: "shoggoth",
    name: "Shoggoth|Shoggoth",
    size: "Enorme|Huge", type: "Aberración|Aberration", al: "Caótico malvado|Chaotic Evil",
    ac: 15, init: "+7 (17)", hp: "172 (15d12 + 75)", speed: "9 m, trepando 9 m, nadando 9 m|30 ft., Climb 30 ft., Swim 30 ft.",
    ab: [22, 16, 21, 20, 17, 8],
    saves: "Des +7, Con +9|Dex +7, Con +9",
    res: "Contundente, cortante, perforante|Bludgeoning, Piercing, Slashing",
    imm: "Frío; agarrado, apresado, derribado|Cold; Grappled, Prone, Restrained",
    senses: "Visión en la oscuridad 36 m; Percepción pasiva 13|Darkvision 120 ft.; Passive Perception 13",
    lang: "Habla Profunda; telepatía 18 m|Deep Speech; telepathy 60 ft.",
    cr: "11", pb: "+4",
    traits: [
      ["Anfibio|Amphibious", "El shoggoth puede respirar aire y agua."],
      ["Imitación|Mimicry", "El shoggoth puede imitar voces y sonidos de animales. Una criatura que oiga la imitación solo puede saber que lo es si supera una prueba de Sabiduría (Perspicacia) CD 13."],
      ["Vulnerable al encantamiento|Susceptible to Charm", "El shoggoth tiene desventaja en las tiradas de salvación para evitar o poner fin al estado de hechizado."],
    ],
    actions: [
      ["Ataque múltiple|Multiattack", "El shoggoth realiza tres ataques de Seudópodo. Puede sustituir un ataque por un uso de Estallido de succión, si está disponible."],
      ["Seudópodo|Pseudopod", "Tirada de ataque cuerpo a cuerpo: +10, alcance 4,5 m. Impacto: 15 (2d8 + 6) de daño contundente más 11 (2d10) de daño de trueno, y la criatura tiene el estado de agarrado (CD 16 para escapar) por uno de sus cuatro seudópodos."],
      ["Estallido de succión (recarga 4-6)|Suction Burst (Recharge 4–6)", "Tirada de salvación de Fuerza: CD 18, una criatura agarrada por el shoggoth. Fallo: 22 (4d10) de daño de trueno, y el objetivo es repelido por el shoggoth: deja de estar agarrado, es empujado hasta 9 m en línea recta alejándose del shoggoth y tiene los estados de ensordecido y aturdido hasta el final de su siguiente turno. Éxito: solo la mitad del daño."],
    ],
    reactions: [["Carrera gélida|Cold Sprint", "Desencadenante: el shoggoth se ve sometido a daño de frío. Respuesta: el shoggoth se mueve hasta su velocidad y puede realizar un ataque de Seudópodo con ventaja."]],
    desc: "Hábitat: ártico, costa, pantano, Infraoscuridad. Tesoro: ninguno.\n\nDepredador amorfo y descomunal. Los shoggoths son horrores masivos y ondulantes que poseen intelectos antiguos y crueles. Creados por los seres primigenios (descritos en este capítulo), los primeros shoggoths construyeron ciudades ciclópeas y realizaron trabajos peligrosos en eras olvidadas. Con el tiempo, los shoggoths se hicieron más fuertes y derrocaron a sus creadores. Desde entonces acechan en las ruinas de sus antiguas ciudades y en lugares ocultos de todo el multiverso. Suelen engendrar en parajes remotos y helados, donde el frío abrasador vigoriza sus cuerpos.",
  }),
  M({
    slug: "emisario-engendro-estelar-menor",
    name: "Emisario engendro estelar menor|Lesser Star Spawn Emissary",
    size: "Mediano o Pequeño|Medium or Small", type: "Aberración|Aberration", al: "Caótico malvado|Chaotic Evil",
    ac: 19, init: "+10 (20)", hp: "241 (21d8 + 147)", speed: "12 m, volando 12 m (levitar)|40 ft., Fly 40 ft. (hover)",
    ab: [21, 18, 24, 25, 20, 23],
    saves: "Int +13, Sab +11, Car +12|Int +13, Wis +11, Cha +12",
    skills: "Conocimiento arcano +19, Engaño +18, Percepción +11|Arcana +19, Deception +18, Perception +11",
    res: "Ácido, fuerza, necrótico, psíquico|Acid, Force, Necrotic, Psychic",
    imm: "Asustado, cansancio, hechizado|Charmed, Exhaustion, Frightened",
    senses: "Visión verdadera 36 m; Percepción pasiva 21|Truesight 120 ft.; Passive Perception 21",
    lang: "Todos; telepatía 36 m|All; telepathy 120 ft.",
    cr: "19", pb: "+6",
    traits: [LR],
    actions: [
      ["Ataque múltiple|Multiattack", "El emisario realiza tres ataques, con Fauces fustigantes o Invertir la carne en cualquier combinación."],
      ["Fauces fustigantes|Lashing Maw", "Tirada de ataque cuerpo a cuerpo: +11, alcance 4,5 m. Impacto: 16 (2d10 + 5) de daño perforante más 13 (3d8) de daño de ácido."],
      ["Invertir la carne|Invert Flesh", "Tirada de salvación de Constitución: CD 21, una criatura que el emisario pueda ver a 36 m o menos. Fallo: 29 (4d10 + 7) de daño de fuerza."],
    ],
    bonus: [["Cambiar de forma|Shape-Shift", "El emisario se transforma en una criatura Pequeña o Mediana, o recupera su forma verdadera. Sus estadísticas de juego, salvo el tamaño, son las mismas en todas las formas. El equipo que lleve puesto o encima no se transforma."]],
    legendary: [
      LEG, LASH,
      ["Retorcer|Twist", "El emisario usa Invertir la carne."],
      ["Deformar el cuerpo|Warp Body", "Tirada de salvación de Constitución: CD 21, una criatura que el emisario pueda ver a 9 m o menos. Fallo: 27 (6d8) de daño de fuerza, y el objetivo tiene el estado de aturdido hasta el comienzo de su siguiente turno. Fallo o éxito: el emisario no puede volver a llevar a cabo esta acción hasta el comienzo de su siguiente turno."],
    ],
    desc: EMISSARIES,
  }),
  M({
    slug: "emisario-engendro-estelar-mayor",
    name: "Emisario engendro estelar mayor|Greater Star Spawn Emissary",
    size: "Enorme|Huge", type: "Aberración|Aberration", al: "Caótico malvado|Chaotic Evil",
    ac: 15, init: "+8 (18)", hp: "304 (21d12 + 168)", speed: "12 m, volando 12 m (levitar)|40 ft., Fly 40 ft. (hover)",
    ab: [24, 13, 26, 27, 22, 25],
    saves: "Con +15, Int +15, Sab +13, Car +14|Con +15, Int +15, Wis +13, Cha +14",
    skills: "Conocimiento arcano +22, Percepción +13|Arcana +22, Perception +13",
    res: "Ácido, fuerza, necrótico, psíquico|Acid, Force, Necrotic, Psychic",
    imm: "Asustado, cansancio, hechizado|Charmed, Exhaustion, Frightened",
    senses: "Visión verdadera 36 m; Percepción pasiva 23|Truesight 120 ft.; Passive Perception 23",
    lang: "Todos; telepatía 36 m|All; telepathy 120 ft.",
    cr: "21", pb: "+7",
    traits: [
      ["Restauración aberrante|Aberrant Restoration", "Si es destruido, el emisario revive con todos sus puntos de golpe en 1 día en el espacio de un farfullador (gibbering mouther) que estuviera a 90 m o menos de él cuando fue destruido; ese farfullador es destruido."],
      LR,
    ],
    actions: [
      ["Ataque múltiple|Multiattack", "El emisario realiza dos ataques, con Fauces fustigantes o Nódulo coagulado en cualquier combinación. Puede sustituir un ataque por Bilis sobrenatural, si está disponible."],
      ["Fauces fustigantes|Lashing Maw", "Tirada de ataque cuerpo a cuerpo: +14, alcance 4,5 m. Impacto: 33 (4d12 + 7) de daño perforante más 18 (4d8) de daño de ácido."],
      ["Nódulo coagulado|Coagulated Nodule", "Tirada de ataque a distancia: +15, distancia 36 m. Impacto: 44 (8d8 + 8) de daño de ácido."],
      ["Bilis sobrenatural (recarga 5-6)|Unearthly Bile (Recharge 5–6)", "Tirada de salvación de Destreza: CD 23, cada criatura en una esfera de 9 m de radio centrada en un punto que el emisario pueda ver a 36 m o menos. Fallo: 54 (12d8) de daño de ácido, y aparece un farfullador (gibbering mouther) en un espacio sin ocupar a 9 m o menos del objetivo. Los farfulladores juegan su turno justo después del emisario, con la misma iniciativa, y luchan hasta ser destruidos. Éxito: solo la mitad del daño."],
    ],
    legendary: [
      LEG,
      ["Mutaciones forzadas|Forced Mutations", "Tirada de salvación de Carisma: CD 23, hasta dos criaturas que el emisario pueda ver a 9 m o menos. Fallo: el objetivo tiene el estado de paralizado hasta el final de su siguiente turno. Fallo o éxito: el emisario no puede volver a llevar a cabo esta acción hasta el comienzo de su siguiente turno."],
      LASH,
    ],
    desc: EMISSARIES,
  }),
  M({
    slug: "esqueleto-de-strahd",
    name: "Esqueleto de Strahd|Strahd Skeleton",
    size: "Mediano|Medium", type: "Muerto viviente|Undead", al: "Legal malvado|Lawful Evil",
    ac: 16, init: "+1 (11)", hp: "65 (10d8 + 20)", speed: "9 m|30 ft.",
    ab: [17, 13, 15, 12, 15, 16],
    saves: "Fue +5|Str +5",
    vul: "Contundente|Bludgeoning",
    imm: "Veneno; asustado, cansancio, envenenado|Poison; Exhaustion, Frightened, Poisoned",
    gear: "Escudo, espada larga|Longsword, Shield",
    senses: "Visión en la oscuridad 18 m; Percepción pasiva 12|Darkvision 60 ft.; Passive Perception 12",
    lang: "Entiende el común, pero no puede hablar|Understands Common but can't speak",
    cr: "4", pb: "+2",
    traits: [["Fortaleza de muerto viviente|Undead Fortitude", "Si el daño reduce al esqueleto a 0 puntos de golpe, hace una tirada de salvación de Constitución (CD 5 + el daño sufrido), a menos que el daño sea radiante o proceda de un crítico. Si la supera, el esqueleto queda en su lugar a 1 punto de golpe."]],
    actions: [
      ["Ataque múltiple|Multiattack", "El esqueleto realiza dos ataques de Espada larga vampírica. Puede sustituir un ataque por un uso de Golpe con el escudo."],
      ["Espada larga vampírica|Vampiric Longsword", "Tirada de ataque cuerpo a cuerpo: +5, alcance 1,5 m. Impacto: 7 (1d8 + 3) de daño cortante más 7 (2d6) de daño necrótico. Los puntos de golpe máximos del objetivo se reducen en una cantidad igual al daño necrótico sufrido."],
      ["Golpe con el escudo|Shield Bash", "Tirada de salvación de Fuerza: CD 13, una criatura a 1,5 m o menos que el esqueleto pueda ver. Fallo: 10 (2d6 + 3) de daño contundente. Si el objetivo es una criatura Mediana o más pequeña, tiene el estado de derribado."],
    ],
    desc: "Hábitat: planar (Páramo Sombrío), Infraoscuridad, urbano. Tesoro: ninguno.\n\nSoldado esquelético del primer vampiro. A veces, los vampiros convierten en soldados esqueléticos a los sirvientes mortales que no son dignos del don del vampirismo. Conocidos como esqueletos de Strahd, en reconocimiento al señor de Barovia que los creó por primera vez, estos soldados muertos vivientes, silenciosos y competentes, empuñan hojas vampíricas. Los esqueletos de Strahd que afilan sus hojas en sangre suelen llevar sus armas de vuelta a sus señores vampiros. Los relatos no se ponen de acuerdo sobre si los vampiros pueden alimentarse de estas hojas ensangrentadas o si simplemente se deleitan con el sacrificio.",
  }),
];
