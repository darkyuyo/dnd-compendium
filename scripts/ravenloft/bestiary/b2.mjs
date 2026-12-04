import { M } from "./_helpers.mjs";

const HEADS_LORE =
  "Hábitat: bosque, pantano, urbano. Tesoro: ninguno.\n\nCabezas voladoras muertas vivientes. Las cabezas de la muerte son cabezas voladoras sin cuerpo, reanimadas mediante magia perversa. Estas cabezas llenas de odio varían en aspecto y estado de descomposición, y algunas poseen poderes sobrenaturales relacionados con los seres que fueron en vida.\n\nRasgos de las cabezas de la muerte (tira dos veces 1d10 o elige). La cabeza es la de… / con…\n\n• 1 — Un oso / Ojos inyectados en sangre\n• 2 — Un cadáver quemado / Babas carmesíes\n• 3 — Una saga / Ojos adicionales\n• 4 — Un humanoide / Pintura facial\n• 5 — Una medusa / Una máscara de hierro\n• 6 — Un azotamentes / Una lengua larguísima\n• 7 — Un nótico / Cabello largo\n• 8 — Un tiburón / Dientes afilados\n• 9 — Un lobo / Dientes de madera\n• 10 — Un alce / Hueso al descubierto";

const FLYBY = ["Vuelo rasante|Flyby", "La cabeza de la muerte no provoca ataques de oportunidad cuando sale volando del alcance de un enemigo."];
const HEAD = {
  size: "Diminuto|Tiny", type: "Muerto viviente|Undead", al: "Caótico malvado|Chaotic Evil",
  ac: 16, init: "+1 (11)", speed: "1,5 m, volando 9 m (levitar)|5 ft., Fly 30 ft. (hover)",
  imm: "Veneno; cansancio, envenenado|Poison; Exhaustion, Poisoned",
};

export default [
  M({
    slug: "marioneta-carronera",
    name: "Marioneta carroñera|Carrionette",
    size: "Diminuto|Tiny", type: "Autómata|Construct", al: "Caótico malvado|Chaotic Evil",
    ac: 15, init: "+4 (14)", hp: "17 (5d4 + 5)", speed: "7,5 m|25 ft.",
    ab: [8, 15, 12, 8, 14, 14],
    skills: "Sigilo +6|Stealth +6",
    res: "Psíquico, veneno|Poison, Psychic",
    imm: "Asustado, cansancio, envenenado, hechizado|Charmed, Exhaustion, Frightened, Poisoned",
    senses: "Visión en la oscuridad 18 m; Percepción pasiva 12|Darkvision 60 ft.; Passive Perception 12",
    lang: "Común y otro idioma|Common plus one other language",
    cr: "1", pb: "+2",
    actions: [
      ["Aguja de plata|Silver Needle", "Tirada de ataque cuerpo a cuerpo: +4, alcance 1,5 m. Impacto: 1 de daño perforante más 3 (1d6) de daño necrótico. Si el objetivo es un humanoide que no está maldito por una marioneta carroñera, queda sometido al siguiente efecto. Tirada de salvación de Carisma: CD 11. Fallo: el objetivo queda maldito durante 1 minuto. Hasta que termine la maldición, tiene el estado de envenenado y su velocidad se reduce en 3 m."],
      ["Intercambio de almas (recarga 5-6)|Soul Swap (Recharge 5–6)", "Tirada de salvación de Carisma: CD 11, un humanoide que la marioneta pueda ver a 4,5 m o menos y que esté maldito por su Aguja de plata. Fallo: la marioneta posee el cuerpo del objetivo, y el objetivo posee el cuerpo de la marioneta y tiene el estado de inconsciente durante 1 hora. Mientras posee otro cuerpo, la marioneta y el objetivo conservan sus alineamientos, sus personalidades, sus puntuaciones de Inteligencia, Sabiduría y Carisma y los idiomas que conocen. Por lo demás, adoptan las estadísticas de juego de la otra criatura, aunque el objetivo no puede usar esta acción de Intercambio de almas.\n\nLa posesión se deshace si el objetivo (en el cuerpo de la marioneta) causa daño a la marioneta (en el cuerpo original del objetivo) con su Aguja de plata. Si cualquiera de los dos cuerpos es destruido, tanto la marioneta como el objetivo mueren."],
    ],
    desc: "Hábitat: urbano. Tesoro: utensilios.\n\nJuguete malvado que cobra vida. Cuando las energías malignas infestan el baúl de juguetes de un niño, los juguetes que antes se amaban pueden convertirse en monstruos malditos. Es el caso de la marioneta carroñera, una muñeca o títere animado que usa su siniestra magia para intercambiar su cuerpo con el de una persona viva.\n\nLas marionetas carroñeras pueden esconderse a plena vista entre un revoltijo de juguetes o un baúl de baratijas olvidadas. Una de ellas puede esperar pacientemente durante años a que la recoja una víctima desprevenida (preferiblemente un aventurero, un comerciante o alguien con autonomía y un cuerpo robusto) para salir a rastras de la mochila del saqueador en mitad de la noche y lanzar un espeluznante ataque por sorpresa.",
  }),
  M({
    slug: "cabeza-de-la-muerte",
    name: "Cabeza de la muerte|Death's Head",
    ...HEAD, hp: "17 (5d4 + 5)",
    ab: [8, 13, 12, 5, 14, 3],
    res: "Necrótico|Necrotic",
    senses: "Percepción pasiva 12|Passive Perception 12",
    cr: "1/2", pb: "+2",
    traits: [FLYBY],
    actions: [["Mordisco|Bite", "Tirada de ataque cuerpo a cuerpo: +3, alcance 1,5 m. Impacto: 3 (1d4 + 1) de daño perforante más 7 (2d6) de daño necrótico."]],
    desc: `${HEADS_LORE}\n\nEl tipo más común de cabeza de la muerte surge de una persona o un animal, quizá víctima de una ejecución injusta o de un terror cazador de cabezas como un dullahan (descrito más adelante en este capítulo). Volando y mordiendo, una cabeza de la muerte acosa a sus víctimas hasta que es destruida.`,
  }),
  M({
    slug: "cabeza-de-la-muerte-aberrante",
    name: "Cabeza de la muerte aberrante|Aberrant Death's Head",
    ...HEAD, hp: "24 (7d4 + 7)",
    ab: [8, 13, 12, 8, 14, 3],
    saves: "Int +1, Sab +4|Int +1, Wis +4",
    res: "Necrótico, psíquico|Necrotic, Psychic",
    senses: "Visión en la oscuridad 18 m; Percepción pasiva 12|Darkvision 60 ft.; Passive Perception 12",
    cr: "1", pb: "+2",
    traits: [FLYBY],
    actions: [["Mordisco desgarramentes|Brain-Rending Bite", "Tirada de ataque cuerpo a cuerpo: +3, alcance 1,5 m. Impacto: 3 (1d4 + 1) de daño perforante más 3 (1d6) de daño psíquico, y el objetivo tiene el estado de asustado hasta el comienzo del siguiente turno de la cabeza de la muerte."]],
    desc: `${HEADS_LORE}\n\nUna cabeza de la muerte que surge de un monstruo aberrante, como un nótico o un azotamentes, puede conservar parte del poder deformador de mentes que tenía en vida.`,
  }),
  M({
    slug: "cabeza-de-la-muerte-petrificadora",
    name: "Cabeza de la muerte petrificadora|Petrifying Death's Head",
    ...HEAD, hp: "21 (6d4 + 6)",
    ab: [8, 12, 13, 5, 14, 3],
    saves: "Con +3|Con +3",
    res: "Necrótico|Necrotic",
    senses: "Visión en la oscuridad 18 m; Percepción pasiva 12|Darkvision 60 ft.; Passive Perception 12",
    cr: "1", pb: "+2",
    traits: [FLYBY],
    actions: [["Mordisco petrificador|Petrifying Bite", "Tirada de ataque cuerpo a cuerpo: +3, alcance 1,5 m. Impacto: 3 (1d4 + 1) de daño perforante más 3 (1d6) de daño necrótico. Si el objetivo es una criatura, queda sometido al siguiente efecto. Tirada de salvación de Constitución: CD 11. Primer fallo: el objetivo tiene el estado de apresado y repite la tirada al final de su siguiente turno si sigue apresado, y el efecto termina si la supera. Segundo fallo: el objetivo tiene el estado de petrificado en lugar de apresado durante 10 minutos, tras lo cual el efecto termina."]],
    desc: `${HEADS_LORE}\n\nUna cabeza de la muerte animada a partir de la cabeza de una criatura petrificadora, como una medusa, conserva la capacidad de petrificar temporalmente a sus víctimas.`,
  }),
  M({
    slug: "arbol-de-cabezas-de-la-muerte",
    name: "Árbol de cabezas de la muerte|Death's Head Tree",
    size: "Enorme|Huge", type: "Planta|Plant", al: "Caótico malvado|Chaotic Evil",
    ac: 15, init: "−1 (9)", hp: "95 (10d12 + 30)", speed: "6 m|20 ft.",
    ab: [18, 8, 16, 5, 10, 13],
    saves: "Fue +6|Str +6",
    imm: "Veneno; cansancio, envenenado|Poison; Exhaustion, Poisoned",
    senses: "Visión ciega 36 m; Percepción pasiva 10|Blindsight 120 ft.; Passive Perception 10",
    cr: "4", pb: "+2",
    traits: [
      ["Ramas colgantes|Overhanging Branches", "Los aliados del árbol pueden terminar voluntariamente su movimiento en el espacio del árbol. Los aliados que estén en el espacio del árbol tienen cobertura media."],
      ["Rebrote impío|Unholy Regrowth", "Si el árbol muere, en 365 días vuelven a crecer 2d6 árboles de cabezas de la muerte en torno al mismo lugar, a menos que lo mate una criatura bajo los efectos del conjuro Bendición usando un arma que cause daño cortante."],
    ],
    actions: [
      ["Ataque múltiple|Multiattack", "El árbol realiza dos ataques de Golpe."],
      ["Golpe|Slam", "Tirada de ataque cuerpo a cuerpo: +6, alcance 3 m. Impacto: 15 (2d10 + 4) de daño contundente."],
      ["Cabeza explosiva|Exploding Head", "Tirada de salvación de Destreza: CD 14, cada criatura en una esfera de 3 m de radio centrada en un punto que el árbol pueda ver a 36 m o menos. Fallo: 10 (3d6) de daño necrótico, y la criatura tiene el estado de envenenado hasta el comienzo del siguiente turno del árbol. Éxito: solo la mitad del daño."],
    ],
    bonus: [["Frutos de cabeza|Head Fruits", "Cada aliado muerto viviente que esté en el espacio del árbol puede llevar a cabo de inmediato una reacción para obtener 5 puntos de golpe temporales."]],
    desc: `${HEADS_LORE}\n\nLos árboles de cabezas de la muerte son plantas blasfemas en las que crecen cabezas de la muerte como frutos inmundos. Brotan en tierras malditas y sus raíces serpentean a través de fosas comunes, campos de batalla o lugares donde ocurrieron tragedias terribles.`,
  }),
];
