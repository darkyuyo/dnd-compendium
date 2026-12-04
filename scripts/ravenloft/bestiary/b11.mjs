import { M } from "./_helpers.mjs";

const ULMIST =
  "Hábitat: cualquiera. Tesoro: cualquiera.\n\nCelosos vencedores de las intenciones malignas. «El mal acecha en todas partes. Con nuestras mentes lo desenterraremos, sondearemos sus profundidades y lo aniquilaremos». Con estas palabras, el sacerdote Ulmed, dotado de poderes psíquicos, fundó la Inquisición Ulmista, una orden de inquisidores psiónicos que busca descubrir y extinguir la maldad que acecha en lo más hondo del corazón de las personas. Desde la depravada ciudad de Malitain, en el Plano Material, la inquisición envía a sus miembros por todo el multiverso para frustrar la labor de cultos malévolos, de horrores que desafían la realidad y del mal inherente a los mortales. Existen sectas de la inquisición en los Dominios del Terror, que actúan en cábalas ocultas o infiltradas en otras fes, como la Iglesia de Ezra.\n\nLa Inquisición Ulmista se organiza en tres órdenes que llevan el nombre de los compañeros de Ulmed: la Orden de Cosima, la Orden de Ansel y la Orden de Tristian. Cada orden se especializa en un poder psiónico distinto y luce un símbolo diferente en su escudo de armas. Algunos inquisidores mantienen rivalidades amistosas con sus compañeros de otras órdenes, pero la mayoría deja a un lado sus rencillas (al menos temporalmente) para trabajar juntos contra el mal.";
const INQ = {
  size: "Mediano o Pequeño|Medium or Small", type: "Humanoide|Humanoid", al: "Legal neutral|Lawful Neutral",
  imm: "Asustado, hechizado|Charmed, Frightened",
  lang: "Común y otros dos idiomas|Common plus two other languages",
  cr: "8", pb: "+3", speed: "9 m|30 ft.",
};
const silvered = (bonus, dmg) => ["Espada larga plateada|Silvered Longsword", `Tirada de ataque cuerpo a cuerpo: ${bonus}, alcance 1,5 m. Impacto: ${dmg} de daño cortante más 4 (1d8) de daño psíquico`];
const CRIT = " Crítico: si el objetivo es una criatura con la forma cambiada, sufre 4 (1d8) de daño cortante adicional.";

export default [
  M({
    slug: "inquisidor-del-fuego-mental",
    name: "Inquisidor del Fuego Mental|Inquisitor of the Mind Fire",
    ...INQ,
    ac: 16, init: "+2 (12)", hp: "104 (16d8 + 32)",
    ab: [10, 14, 15, 17, 16, 21],
    saves: "Int +6, Sab +6, Car +8|Int +6, Wis +6, Cha +8",
    skills: "Perspicacia +6, Percepción +6|Insight +6, Perception +6",
    gear: "Coraza, arma plateada (espada larga)|Breastplate, Silvered Weapon (Longsword)",
    senses: "Visión verdadera 9 m; Percepción pasiva 16|Truesight 30 ft.; Passive Perception 16",
    actions: [
      ["Ataque múltiple|Multiattack", "El inquisidor realiza tres ataques de Espada larga plateada o usa Fuego mental tres veces. Puede sustituir un ataque o un uso de Fuego mental por un uso de Lanzamiento de conjuros para lanzar Inmovilizar monstruo, si está disponible."],
      (([n, d]) => [n, `${d}, y el objetivo tiene el estado de asustado hasta el comienzo del siguiente turno del inquisidor.${CRIT}`])(silvered("+8", "14 (2d8 + 5)")),
      ["Orden del inquisidor (recarga 5-6)|Inquisitor's Command (Recharge 5–6)", "Tirada de salvación de Sabiduría: CD 16, cada criatura que elija el inquisidor y que pueda ver a 18 m o menos. Fallo: el objetivo tiene el estado de hechizado hasta el comienzo del siguiente turno del inquisidor. En el turno del objetivo hechizado, el inquisidor puede controlar telepáticamente su movimiento y hacer que lleve a cabo la acción de Atacar (el inquisidor elige el objetivo), la acción de Correr o ninguna acción."],
      ["Fuego mental|Mind Fire", "Tirada de salvación de Inteligencia: CD 16, una criatura que el inquisidor pueda ver a 36 m o menos. Fallo: 9 (1d8 + 5) de daño psíquico, y el objetivo tiene el estado de aturdido hasta el comienzo del siguiente turno del inquisidor."],
      ["Lanzamiento de conjuros|Spellcasting", "El inquisidor lanza uno de los siguientes conjuros, sin necesidad de componentes y usando Carisma como aptitud mágica (CD de salvación de conjuros 16):\n\nA voluntad: Detectar magia, Detectar pensamientos, Disipar magia, Mano de mago (la mano es invisible), Recado\n1/día cada uno: Inmovilizar monstruo, Modificar recuerdo"],
    ],
    desc: `${ULMIST}\n\nLa Orden de Cosima aprovecha el Fuego Mental, el nombre que dan al fuego del pensamiento que arde en la mente de cada persona. Los inquisidores de esta orden usan sus poderes psíquicos para leer pensamientos, remodelar recuerdos y dominar a los recalcitrantes. Representan a su orden con el símbolo de un ojo en llamas.`,
  }),
  M({
    slug: "inquisidor-de-la-espada",
    name: "Inquisidor de la Espada|Inquisitor of the Sword",
    ...INQ,
    ac: 16, init: "+2 (12)", hp: "120 (16d8 + 48)",
    ab: [12, 14, 17, 15, 18, 16],
    saves: "Int +5, Sab +7, Car +6|Int +5, Wis +7, Cha +6",
    skills: "Acrobacias +5, Perspicacia +7, Percepción +7|Acrobatics +5, Insight +7, Perception +7",
    gear: "Coraza, arma plateada (espada larga)|Breastplate, Silvered Weapon (Longsword)",
    senses: "Visión verdadera 9 m; Percepción pasiva 17|Truesight 30 ft.; Passive Perception 17",
    traits: [["Control metabólico|Metabolic Control", "Al comienzo de cada uno de sus turnos, si el inquisidor tiene al menos 1 punto de golpe, recupera 10 puntos de golpe y puede poner fin a un estado que lo afecte."]],
    actions: [
      ["Ataque múltiple|Multiattack", "El inquisidor realiza tres ataques de Espada larga plateada."],
      (([n, d]) => [n, `${d}.${CRIT} Impacto o fallo: el inquisidor puede teletransportarse hasta 18 m a un espacio sin ocupar que pueda ver.`])(silvered("+7", "13 (2d8 + 4)")),
      ["Lanzamiento de conjuros|Spellcasting", "El inquisidor lanza uno de los siguientes conjuros, sin necesidad de componentes y usando Sabiduría como aptitud mágica (CD de salvación de conjuros 15):\n\nA voluntad: Detectar magia, Detectar pensamientos, Disipar magia, Mano de mago (la mano es invisible), Recado\n1/día cada uno: Invisibilidad mejorada, Puerta dimensional, Volar"],
    ],
    desc: `${ULMIST}\n\nLos inquisidores de la Orden de Ansel se someten a un ascetismo severo para potenciar sus cuerpos con energía psiónica. Son el brazo armado de la inquisición y los representa una espada.`,
  }),
  M({
    slug: "inquisidor-del-tomo",
    name: "Inquisidor del Tomo|Inquisitor of the Tome",
    ...INQ,
    ac: 14, init: "+1 (11)", hp: "88 (16d8 + 16)",
    ab: [10, 12, 12, 19, 16, 15],
    saves: "Int +7, Sab +6, Car +5|Int +7, Wis +6, Cha +5",
    skills: "Conocimiento arcano +10, Historia +7, Naturaleza +7, Religión +10|Arcana +10, History +7, Nature +7, Religion +10",
    gear: "Espada larga|Longsword",
    senses: "Visión verdadera 9 m; Percepción pasiva 13|Truesight 30 ft.; Passive Perception 13",
    actions: [
      ["Ataque múltiple|Multiattack", "El inquisidor realiza tres ataques de Hoja de fuerza. Puede sustituir un ataque por un uso de Lanzamiento de conjuros para lanzar Esfera resiliente de Otiluke o Telequinesis, si está disponible."],
      ["Hoja de fuerza|Force Blade", "Tirada de ataque cuerpo a cuerpo o a distancia: +7, alcance 1,5 m o distancia 36 m. Impacto: 22 (4d8 + 4) de daño de fuerza. Si el objetivo es una criatura Grande o más pequeña, es empujado hasta 3 m en línea recta alejándose del inquisidor."],
      ["Lanzamiento de conjuros|Spellcasting", "El inquisidor lanza uno de los siguientes conjuros, sin necesidad de componentes y usando Inteligencia como aptitud mágica (CD de salvación de conjuros 15):\n\nA voluntad: Armadura de mago (incluida en la CA), Detectar magia, Disipar magia, Mano de mago (la mano es invisible), Recado\n1/día cada uno: Esfera resiliente de Otiluke, Telequinesis"],
    ],
    bonus: [["Implosión (recarga 4-6)|Implode (Recharge 4–6)", "Tirada de salvación de Destreza: CD 15, cada criatura en una esfera de 6 m de radio centrada en un punto que el inquisidor pueda ver a 36 m o menos. Fallo: 27 (6d8) de daño de fuerza, y el objetivo tiene el estado de derribado y es atraído hasta 6 m en línea recta hacia el centro de la esfera. Éxito: solo la mitad del daño."]],
    desc: `${ULMIST}\n\nLa Orden de Tristian aprovecha los poderes que proceden del estudio y la observación cuidadosos, más que de la magia innata o de los músculos entrenados. Sus miembros usan la fuerza telequinética para alterar el entorno, atrapar a sus enemigos y destruir a los malhechores. Como eruditos de la inquisición, se representan con un tomo.`,
  }),
  M({
    slug: "horror-indescriptible",
    name: "Horror indescriptible|Unspeakable Horror",
    size: "Enorme|Huge", type: "Monstruosidad|Monstrosity", al: "Caótico malvado|Chaotic Evil",
    ac: 13, init: "+4 (14)", hp: "126 (12d12 + 48)", speed: "12 m|40 ft.",
    ab: [21, 13, 19, 3, 14, 17],
    saves: "Con +7, Sab +5|Con +7, Wis +5",
    res: "Ácido, frío, necrótico, veneno|Acid, Cold, Necrotic, Poison",
    imm: "Agarrado, apresado, asustado, derribado|Frightened, Grappled, Prone, Restrained",
    senses: "Visión verdadera 18 m; Percepción pasiva 12|Truesight 60 ft.; Passive Perception 12",
    cr: "8", pb: "+3",
    traits: [
      ["Forma incomprensible|Incomprehensible Form", "Las tiradas de ataque contra el horror tienen desventaja. Este rasgo queda anulado mientras el horror tenga el estado de incapacitado."],
      ["Regeneración|Regeneration", "El horror recupera 10 puntos de golpe al comienzo de cada uno de sus turnos si tiene al menos 1 punto de golpe."],
      ["Aura aterradora|Terrifying Aura", "El horror irradia un aura en una emanación de 4,5 m mientras no tenga el estado de incapacitado. Tirada de salvación de Sabiduría: CD 15, cualquier enemigo que empiece su turno en el aura. Fallo: el objetivo tiene el estado de asustado hasta el comienzo de su siguiente turno. Mientras esté asustado de este modo, tiene el estado de paralizado. Éxito: el objetivo es inmune al aura de este horror durante 24 horas."],
    ],
    actions: [
      ["Ataque múltiple|Multiattack", "El horror realiza tres ataques de Asalto fantasmagórico."],
      ["Asalto fantasmagórico|Phantasmic Assault", "Tirada de ataque cuerpo a cuerpo o a distancia: +8, alcance 1,5 m o distancia 18 m. Impacto: 14 (4d6) de daño de frío, necrótico, de veneno o psíquico (a elección del horror)."],
    ],
    reactions: [["Deformar la mente|Warp Mind", "Desencadenante: una criatura que el horror pueda ver a 36 m o menos de él lleva a cabo la acción de Estudiar o hace una tirada de salvación de Constitución para mantener la concentración. Respuesta (tirada de salvación de Sabiduría): CD 15, la criatura desencadenante. Fallo: 7 (2d6) de daño psíquico, y el objetivo tiene el estado de aturdido hasta el final de su siguiente turno."]],
    desc: "Hábitat: cualquiera. Tesoro: ninguno.\n\nMonstruo aterrador de las Brumas. Los horrores indescriptibles son un anatema para el resto de la vida del multiverso. Sus formas cambian constantemente de maneras que desafían y trastornan la realidad. Quienes contemplan a estos seres comprenden al instante su absoluta y espantosa anomalía. Esas revelaciones suelen ser lo último que presencian los testigos antes de ser disueltos por fuerzas discordantes y destructivas.",
  }),
];
