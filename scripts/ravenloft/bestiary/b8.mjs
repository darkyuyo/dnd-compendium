import { M } from "./_helpers.mjs";

const KILLERS =
  "Hábitat: cualquiera. Tesoro: armamento.\n\nAsesinos ligados a un pacto. Los asesinos implacables son maníacos retorcidos por los infernales, surgidos de mortales que hicieron pactos con fuerzas nefastas. Sus poderes varían según sus obsesiones y el origen de su poder.";
const LEG = ["Usos de acciones legendarias: 3|Legendary Action Uses: 3", "Justo después del turno de otra criatura, puede gastar un uso para llevar a cabo una de las siguientes acciones. Recupera todos los usos gastados al comienzo de cada uno de sus turnos."];
const FIEND = { type: "Infernal|Fiend", al: "Neutral malvado|Neutral Evil", lang: "Entiende todos los idiomas, pero no puede hablar|Understands all but can't speak" };

export default [
  M({
    slug: "acuchillador-implacable",
    name: "Acuchillador implacable|Relentless Slasher",
    size: "Mediano|Medium", ...FIEND,
    ac: 15, init: "+4 (14)", hp: "91 (14d8 + 28)", speed: "12 m|40 ft.",
    ab: [12, 18, 14, 14, 15, 16],
    saves: "Fue +4, Des +7, Con +5, Sab +5|Str +4, Dex +7, Con +5, Wis +5",
    imm: "Asustado, hechizado|Charmed, Frightened",
    senses: "Visión en la oscuridad 36 m; Percepción pasiva 12|Darkvision 120 ft.; Passive Perception 12",
    cr: "8", pb: "+3",
    traits: [["Resistencia legendaria (1/día)|Legendary Resistance (1/Day)", "Si el acuchillador falla una tirada de salvación, puede decidir superarla."]],
    actions: [
      ["Ataque múltiple|Multiattack", "El acuchillador realiza dos ataques de Cuchillo del acuchillador."],
      ["Cuchillo del acuchillador|Slasher's Knife", "Tirada de ataque cuerpo a cuerpo o a distancia: +7, alcance 1,5 m o distancia 9/18 m. Impacto: 9 (2d4 + 4) de daño cortante más 21 (6d6) de daño necrótico."],
    ],
    legendary: [
      LEG,
      ["Cuchillo rastreador|Homing Knife", "Tirada de salvación de Destreza: CD 15, una criatura a 36 m o menos a la que el acuchillador haya impactado con su Cuchillo del acuchillador en las últimas 24 horas. Fallo: 11 (2d6 + 4) de daño cortante."],
      ["Golpe evanescente|Vanishing Strike", "El acuchillador realiza un ataque de Cuchillo del acuchillador y después se teletransporta hasta 9 m a un espacio sin ocupar que pueda ver. No puede volver a llevar a cabo esta acción hasta el comienzo de su siguiente turno."],
    ],
    desc: `${KILLERS}\n\nUn acuchillador implacable persigue a su presa con una obsesión absoluta. Lleva a cabo su sangrienta labor en silencio y después se desvanece entre las sombras y la infamia.`,
  }),
  M({
    slug: "pesadilla-implacable",
    name: "Pesadilla implacable|Relentless Nightmare",
    size: "Mediano|Medium", ...FIEND,
    ac: 17, init: "+8 (18)", hp: "144 (17d8 + 68)", speed: "9 m|30 ft.",
    ab: [20, 18, 19, 13, 16, 18],
    saves: "Des +8, Con +8, Car +8|Dex +8, Con +8, Cha +8",
    imm: "Asustado, cansancio, hechizado|Charmed, Exhaustion, Frightened",
    senses: "Visión en la oscuridad 36 m; Percepción pasiva 13|Darkvision 120 ft.; Passive Perception 13",
    cr: "11", pb: "+4",
    traits: [
      ["Resistencia legendaria (2/día)|Legendary Resistance (2/Day)", "Si la pesadilla falla una tirada de salvación, puede decidir superarla."],
      ["Restauración pesadillesca|Nightmarish Restoration", "Si la pesadilla muere, su cuerpo se desvanece en bruma y obtiene un cuerpo nuevo en 1d10 días, reviviendo con todos sus puntos de golpe en el espacio sin ocupar más cercano junto a una criatura inconsciente maldita por su Lanza del acechador. Este rasgo no funciona si no queda ningún objetivo maldito de este modo."],
    ],
    actions: [
      ["Ataque múltiple|Multiattack", "La pesadilla realiza dos ataques de Lanza del acechador. Puede sustituir un ataque por un uso de Mirada agotadora."],
      ["Lanza del acechador|Haunter's Spear", "Tirada de ataque cuerpo a cuerpo o a distancia: +9, alcance 3 m o distancia 18 m. Impacto: 14 (2d8 + 5) de daño perforante más 10 (3d6) de daño psíquico. Además, el objetivo queda maldito por la pesadilla si no lo estaba ya. Hasta que termine esta maldición, terminar un descanso largo no reduce el nivel de cansancio del objetivo."],
      ["Mirada agotadora|Exhausting Gaze", "Tirada de salvación de Sabiduría: CD 16, una criatura que la pesadilla pueda ver a 18 m o menos. Fallo: 14 (4d6) de daño psíquico, y el objetivo gana 1 nivel de cansancio."],
    ],
    legendary: [
      LEG,
      ["Paseo onírico|Dreamwalk", "La pesadilla se teletransporta a un espacio sin ocupar a 1,5 m o menos de una criatura que pueda ver y después realiza un ataque de Lanza del acechador."],
      ["Narcotizar|Narcotize", "La pesadilla elige como objetivo a una criatura que pueda ver a 36 m o menos y que esté maldita por su Lanza del acechador. El objetivo sufre 7 (2d6) de daño psíquico y tiene el estado de inconsciente durante 1 hora, hasta que sufra daño o hasta que una criatura que esté a 1,5 m o menos de él lleve a cabo una acción para despertarlo."],
    ],
    desc: `${KILLERS}\n\nUna pesadilla implacable usa magia inmunda para sumir a sus víctimas en un sueño agitado antes de atacarlas. Si es destruida, puede volver a formarse a partir de los sueños de cualquier criatura marcada con su maldición.`,
  }),
  M({
    slug: "coloso-implacable",
    name: "Coloso implacable|Relentless Juggernaut",
    size: "Grande|Large", ...FIEND,
    ac: 16, init: "+1 (11)", hp: "168 (16d10 + 80)", speed: "9 m|30 ft.",
    ab: [22, 12, 20, 8, 15, 16],
    saves: "Des +5, Sab +6, Car +7|Dex +5, Wis +6, Cha +7",
    imm: "Asustado, cansancio, hechizado|Charmed, Exhaustion, Frightened",
    senses: "Visión en la oscuridad 36 m; Percepción pasiva 12|Darkvision 120 ft.; Passive Perception 12",
    cr: "12", pb: "+4",
    traits: [
      ["Resistencia legendaria (3/día)|Legendary Resistance (3/Day)", "Si el coloso falla una tirada de salvación, puede decidir superarla."],
      ["Regeneración|Regeneration", "El coloso recupera 10 puntos de golpe al comienzo de cada uno de sus turnos. Si sufre daño radiante o daño de un crítico, este rasgo no funciona en su siguiente turno. El coloso solo muere si empieza su turno con 0 puntos de golpe y no se regenera."],
      ["Monstruo de asedio|Siege Monster", "El coloso causa el doble de daño a objetos y estructuras."],
    ],
    actions: [
      ["Ataque múltiple|Multiattack", "El coloso realiza dos ataques, con Hoja del verdugo o Piedra aplastante en cualquier combinación."],
      ["Hoja del verdugo|Executioner's Blade", "Tirada de ataque cuerpo a cuerpo: +10, alcance 3 m. Impacto: 19 (3d8 + 6) de daño cortante, y la velocidad del objetivo se reduce en 3 m hasta el final del siguiente turno del coloso."],
      ["Piedra aplastante|Crushing Stone", "Tirada de ataque a distancia: +10, distancia 18 m. Impacto: 13 (2d6 + 6) de daño contundente, y el objetivo tiene el estado de incapacitado hasta el comienzo del siguiente turno del coloso."],
    ],
    legendary: [
      LEG,
      ["Avance implacable|Implacable Advance", "El coloso se mueve hasta la mitad de su velocidad, ignorando el terreno difícil. Cada criatura que esté en su camino queda sometida al siguiente efecto. Tirada de salvación de Fuerza: CD 18. Fallo: 7 (2d6) de daño contundente, y el objetivo tiene el estado de derribado. Fallo o éxito: el coloso no puede volver a llevar a cabo esta acción hasta el comienzo de su siguiente turno."],
      ["Hoja barredora|Sweeping Blade", "Tirada de salvación de Destreza: CD 18, cada criatura en un cono de 4,5 m. Fallo: 11 (1d10 + 6) de daño cortante, y el objetivo es atraído hasta 3 m en línea recta hacia el coloso."],
    ],
    desc: `${KILLERS}\n\nLos colosos implacables son brutos enormes que acechan sin descanso a sus objetivos. Empuñan hojas fabricadas especialmente y piedras romas como instrumentos de aniquilación.`,
  }),
  M({
    slug: "rudolph-van-richten",
    name: "Rudolph van Richten|Rudolph van Richten",
    size: "Mediano|Medium", type: "Humanoide (humano)|Humanoid (Human)", al: "Legal bueno|Lawful Good",
    ac: 13, init: "+2 (12)", hp: "105 (14d8 + 42)", speed: "9 m|30 ft.",
    ab: [9, 14, 16, 17, 18, 15],
    saves: "Con +6, Sab +7|Con +6, Wis +7",
    skills: "Conocimiento arcano +6, Medicina +7, Percepción +7, Religión +6, Juego de manos +5|Arcana +6, Medicine +7, Perception +7, Religion +6, Sleight of Hand +5",
    gear: "Armadura de cuero, ballesta de mano|Hand Crossbow, Leather Armor",
    senses: "Percepción pasiva 17|Passive Perception 17",
    lang: "Abisal, común, élfico, infernal|Abyssal, Common, Elvish, Infernal",
    cr: "5", pb: "+3",
    traits: [["Escudo de Erasmus|Shield of Erasmus", "Mientras esté maltrecho, Rudolph tiene resistencia al daño de fuerza, psíquico y de veneno."]],
    actions: [
      ["Ataque múltiple|Multiattack", "Rudolph realiza tres ataques, con Bastón estoque de plata o Ballesta de mano en cualquier combinación."],
      ["Bastón estoque de plata|Silver Sword Cane", "Tirada de ataque cuerpo a cuerpo: +5, alcance 1,5 m. Impacto: 5 (1d6 + 2) de daño cortante más 5 (2d4) de daño radiante. Crítico: el objetivo tiene el estado de envenenado hasta que termine un descanso largo. Hace una tirada de salvación de Constitución CD 15 al final de cada hora y el efecto termina si la supera."],
      ["Ballesta de mano|Hand Crossbow", "Tirada de ataque a distancia: +5, distancia 9/36 m. Impacto: 5 (1d6 + 2) de daño perforante más 5 (2d4) de daño radiante."],
      ["Repeler el mal (recarga 5-6)|Repel Evil (Recharge 5–6)", "Tirada de salvación de Carisma: CD 15, cada criatura que Rudolph elija en un cono de 9 m. Fallo: 18 (4d8) de daño psíquico, y el objetivo tiene el estado de asustado hasta el final del siguiente turno de Rudolph. Éxito: solo la mitad del daño."],
    ],
    bonus: [["Ayuda oculta (2/día)|Occult Aid (2/Day)", "Rudolph lanza Curar heridas, Disipar el bien y el mal o Santuario, usando Sabiduría como modificador de lanzamiento de conjuros (CD de salvación de conjuros 15)."]],
    desc: "Cazador de vampiros maldito. En tiempos mejores, Rudolph van Richten vivía con su esposa, Ingrid, y su hijo, Erasmus, en la casa familiar a las afueras de Rivalis, en el dominio de Darkon. El impetuoso doctor Rudolph tuvo un enfrentamiento con los Radanavich, una familia de bandoleros disfrazados de viajeros vistani. Cuando el doctor se negó a tratar a uno de los miembros de la familia que estaba gravemente enfermo, la líder del grupo, Irena Radanavich, ordenó a su banda que secuestrara al hijo de Rudolph. Después vendió al joven al barón vampiro Metus. Rudolph persiguió a los Radanavich, desmanteló su operación criminal y llevó a Irena ante la justicia, pero no sin antes sufrir su maldición: «Que vivas siempre entre monstruos y veas morir bajo sus garras a todos los que amas».\n\nCuando Rudolph dio con su hijo desaparecido, la maldición ya había surtido efecto: Erasmus había sido transformado en un engendro vampírico de Metus. Rudolph puso fin al sufrimiento de su hijo clavándole una estaca de madera en el pecho.\n\nEste acto violento engendró más derramamiento de sangre: el barón Metus vengó a su sirviente asesinado matando a Ingrid, la esposa de Rudolph. Aunque Rudolph acabó matando al malvado barón, el horror de la destrucción de su familia lo sigue atormentando.\n\nRudolph se ha comprometido a desenmascarar los males que acechan en la Tierra de las Brumas: caza monstruos, pone fin a maldiciones y proporciona a otros las herramientas para hacer lo mismo. Su reputación y sus escritos se han difundido por los dominios. Sus obras publicadas, como la Guía de Van Richten sobre los vampiros y la Guía de Van Richten sobre las bestias cambiaformas, le han granjeado tanto seguidores como desdén en los círculos académicos. Aun así, sus buenas obras han tocado muchas vidas y le han hecho ganar aliados por todas partes.\n\nRudolph vive en Mordentshire, en el dominio de Mordent. Desde su modesta herboristería mantiene correspondencia con eruditos y cazadores de monstruos de todos los dominios, investiga criaturas horribles y fabrica herramientas para combatir el mal. Con frecuencia viaja a otros dominios para investigar o ayudar a sus amigos.\n\nA lo largo de los años, Rudolph ha vivido aventuras junto a héroes como el cazador de monstruos George Weathermay y los detectives Alanik Ray y Arthur Sedgewick. Una nueva generación de héroes, entre ellos Ez d'Avenir y Gennifer y Laurie Weathermay-Foxgrove, ha aprendido del doctor y continúa su lucha contra el mal.\n\nSin que Rudolph lo sepa, Erasmus vela por su padre. El espíritu de aquel joven artístico y reflexivo ronda al anciano van Richten y lo ayuda a él y a sus aliados con orientaciones y ánimos sutiles.\n\nRudolph sabe que su edad o su vocación acabarán poniendo fin a sus esfuerzos. Cada vez más, dirige sus investigaciones hacia Barovia y su señor vampiro, Strahd von Zarovich, convencido de que guardan las claves para deshacer innumerables males en toda la Tierra de las Brumas.",
  }),
];
