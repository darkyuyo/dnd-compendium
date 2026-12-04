import { M } from "./_helpers.mjs";

const ZOMBIES =
  "Hábitat: planar (Páramo Sombrío), Infraoscuridad, urbano. Tesoro: ninguno.\n\nCadáveres reanimados implacables. Los zombis de Ravenloft adoptan muchas formas monstruosas. Estos horrores muertos vivientes ensucian y acosan a cualquier ser vivo que se cruce en su camino.";
const FORTITUDE = ["Fortaleza de muerto viviente|Undead Fortitude", "Si el daño reduce al zombi a 0 puntos de golpe, hace una tirada de salvación de Constitución (CD 5 + el daño sufrido), a menos que el daño sea radiante o proceda de un crítico. Si la supera, el zombi queda en su lugar a 1 punto de golpe."];
const ZLANG = "Entiende el común y otro idioma, pero no puede hablar|Understands Common plus one other language but can't speak";

export default [
  M({
    slug: "yithiano",
    name: "Yithiano|Yithian",
    size: "Grande|Large", type: "Aberración|Aberration", al: "Caótico neutral|Chaotic Neutral",
    ac: 14, init: "+5 (15)", hp: "180 (19d10 + 76)", speed: "9 m|30 ft.",
    ab: [18, 10, 18, 21, 18, 19],
    saves: "Con +9, Int +10|Con +9, Int +10",
    imm: "Psíquico; asustado, envenenado, hechizado|Psychic; Charmed, Frightened, Poisoned",
    senses: "Visión verdadera 18 m; Percepción pasiva 14|Truesight 60 ft.; Passive Perception 14",
    lang: "Habla Profunda; telepatía 36 m|Deep Speech; telepathy 120 ft.",
    cr: "15", pb: "+5",
    traits: [
      ["Resistencia mágica|Magic Resistance", "El yithiano tiene ventaja en las tiradas de salvación contra conjuros y otros efectos mágicos."],
      ["Mente blindada|Shielded Mind", "Los pensamientos del yithiano no pueden leerse por ningún medio, y otras criaturas solo pueden comunicarse telepáticamente con él si se lo permite."],
    ],
    actions: [
      ["Ataque múltiple|Multiattack", "El yithiano realiza tres ataques de Pinza. Puede sustituir un ataque por un uso de Sorber."],
      ["Pinza|Pincer", "Tirada de ataque cuerpo a cuerpo: +9, alcance 3 m. Impacto: 18 (4d6 + 4) de daño perforante, y la criatura tiene el estado de agarrado (CD 14 para escapar)."],
      ["Sorber|Sup", "Tirada de salvación de Inteligencia: CD 18, una criatura a 3 m o menos que tenga el estado de agarrado, incapacitado o apresado. Fallo: 15 (3d6 + 5) de daño psíquico. Los puntos de golpe máximos del objetivo se reducen en una cantidad igual al daño sufrido, y el yithiano recupera esa misma cantidad de puntos de golpe."],
    ],
    bonus: [
      ["Intercambio mental (recarga 6)|Mind Swap (Recharge 6)", "Tirada de salvación de Inteligencia: CD 18, un humanoide que el yithiano pueda ver a 1,5 m o menos. Fallo: el yithiano posee al objetivo; el yithiano desaparece y el objetivo tiene el estado de incapacitado y pierde el control de su cuerpo. Ahora el yithiano controla el cuerpo; el objetivo no es consciente de sus acciones. El yithiano no puede ser objetivo de ningún ataque, conjuro ni otro efecto. Sus estadísticas de juego siguen siendo las mismas, salvo que usa la velocidad y los modificadores de Fuerza, Destreza y Constitución del objetivo poseído. Sabe todo lo que sabía el objetivo.\n\nLa posesión dura hasta que el cuerpo cae a 0 puntos de golpe o hasta que el yithiano lo abandona como acción adicional. Cuando termina la posesión, el yithiano regresa a su cuerpo, que aparece a 1,5 m o menos del objetivo. El objetivo queda aturdido durante 1 minuto por recuerdos alienígenas y es inmune al Intercambio mental de este yithiano durante 24 horas. Éxito: el objetivo es inmune al Intercambio mental durante 24 horas."],
      ["Magia sobrenatural (2/día)|Eldritch Magic (2/Day)", "El yithiano lanza Asesino fantasmal, Clarividencia, Modificar recuerdo o Transporte vegetal, sin necesidad de componentes y usando Inteligencia como aptitud mágica (CD de salvación de conjuros 18)."],
    ],
    desc: "Hábitat: desierto, Infraoscuridad, urbano. Tesoro: arcano.\n\nIntercambiador de cuerpos alienígena y fúngico. Los yithianos son eruditos que viajan por el cosmos, con cuerpos cónicos característicos y cuatro extremidades que terminan en pinzas, estructuras sensoriales y órganos de comunicación parecidos a flautas. Buscan secretos para añadirlos a sus vastas bibliotecas e investigan intercambiando su mente con la de los habitantes de otros mundos, a veces de forma indefinida. Cuando un yithiano intercambia su mente con la de una criatura, atrapa la mente de su víctima en el cuerpo del yithiano, que se teletransporta a su insondable mundo natal alienígena.",
  }),
  M({
    slug: "enjambre-de-miembros-de-zombi",
    name: "Enjambre de miembros de zombi|Swarm of Zombie Limbs",
    size: "Mediano|Medium", type: "Enjambre de muertos vivientes Diminutos|Swarm of Tiny Undead", al: "Neutral malvado|Neutral Evil",
    ac: 12, init: "+2 (12)", hp: "26 (4d8 + 8)", speed: "9 m|30 ft.",
    ab: [12, 14, 14, 1, 5, 3],
    imm: "Necrótico, veneno; agarrado, apresado, asustado, aturdido, cansancio, derribado, envenenado, hechizado, paralizado, petrificado|Necrotic, Poison; Charmed, Exhaustion, Frightened, Grappled, Paralyzed, Petrified, Poisoned, Prone, Restrained, Stunned",
    senses: "Visión ciega 9 m; Percepción pasiva 7|Blindsight 30 ft.; Passive Perception 7",
    cr: "1", pb: "+2",
    traits: [["Enjambre|Swarm", "El enjambre puede ocupar el espacio de otra criatura y viceversa, y puede moverse a través de cualquier abertura lo bastante grande para un trozo Diminuto de carne. El enjambre no puede recuperar puntos de golpe ni obtener puntos de golpe temporales."]],
    actions: [["Carne podrida|Rotten Flesh", "Tirada de ataque cuerpo a cuerpo: +4, alcance 1,5 m. Impacto: 9 (2d6 + 2) de daño necrótico, o 5 (1d6 + 2) de daño necrótico si el enjambre está maltrecho, y el objetivo tiene el estado de envenenado hasta el final de su siguiente turno."]],
    desc: `${ZOMBIES}\n\nA veces, desmembrar a un zombi no basta para acabar con su rabia imperecedera. Los enjambres de miembros de zombi se reaniman a partir de los restos de carne que desprenden los zombis y se abalanzan sobre los desdichados cazadores de monstruos que creían, equivocadamente, haber terminado su trabajo.`,
  }),
  M({
    slug: "zombi-propagador-de-plaga",
    name: "Zombi propagador de plaga|Zombie Plague Spreader",
    size: "Mediano|Medium", type: "Muerto viviente|Undead", al: "Neutral malvado|Neutral Evil",
    ac: 10, init: "+0 (10)", hp: "78 (12d8 + 24)", speed: "9 m|30 ft.",
    ab: [16, 10, 15, 3, 5, 5],
    res: "Necrótico|Necrotic",
    imm: "Veneno; cansancio, envenenado, hechizado|Poison; Charmed, Exhaustion, Poisoned",
    senses: "Visión en la oscuridad 18 m; Percepción pasiva 7|Darkvision 60 ft.; Passive Perception 7",
    lang: ZLANG,
    cr: "4", pb: "+2",
    traits: [
      FORTITUDE,
      ["Aura vírica|Viral Aura", "Tirada de salvación de Constitución: CD 12, cualquier criatura que empiece su turno en una emanación de 3 m que se origine en el zombi. Fallo: el objetivo tiene el estado de envenenado hasta el comienzo de su siguiente turno. Mientras esté envenenado, no puede recuperar puntos de golpe. Éxito: la criatura es inmune al Aura vírica de este zombi durante 24 horas."],
    ],
    actions: [
      ["Ataque múltiple|Multiattack", "El zombi realiza dos ataques de Golpe."],
      ["Golpe|Slam", "Tirada de ataque cuerpo a cuerpo: +5, alcance 1,5 m. Impacto: 6 (1d6 + 3) de daño contundente más 9 (2d8) de daño necrótico."],
      ["Miasma virulento (1/día)|Virulent Miasma (1/Day)", "Tirada de salvación de Constitución: CD 12, cada criatura en una emanación de 9 m que se origine en el zombi. Fallo: 14 (4d6) de daño de veneno. Éxito: la mitad del daño. Fallo o éxito: si este daño reduce al objetivo a 0 puntos de golpe, muere y se alza 1 minuto después como un zombi."],
    ],
    desc: `${ZOMBIES}\n\nLos nigromantes que desean sembrar el mayor caos tóxico posible suelen crear zombis propagadores de plaga para que hagan el trabajo sucio por ellos.`,
  }),
  M({
    slug: "coagulo-de-zombis",
    name: "Coágulo de zombis|Zombie Clot",
    size: "Enorme|Huge", type: "Muerto viviente|Undead", al: "Neutral malvado|Neutral Evil",
    ac: 12, init: "+0 (10)", hp: "104 (11d12 + 33)", speed: "12 m|40 ft.",
    ab: [20, 10, 16, 3, 8, 10],
    saves: "Con +6|Con +6",
    imm: "Veneno; aturdido, cansancio, derribado, envenenado, hechizado, paralizado, petrificado|Poison; Charmed, Exhaustion, Paralyzed, Petrified, Poisoned, Prone, Stunned",
    senses: "Visión en la oscuridad 18 m; Percepción pasiva 9|Darkvision 60 ft.; Passive Perception 9",
    lang: ZLANG,
    cr: "6", pb: "+3",
    traits: [
      ["Hedor mortal|Deathly Stench", "Tirada de salvación de Constitución: CD 14, cualquier criatura que empiece su turno en una emanación de 3 m que se origine en el zombi. Fallo: 9 (2d8) de daño de veneno, y el objetivo tiene el estado de envenenado hasta el comienzo de su siguiente turno."],
      FORTITUDE,
    ],
    actions: [
      ["Ataque múltiple|Multiattack", "El zombi realiza dos ataques de Golpe."],
      ["Golpe|Slam", "Tirada de ataque cuerpo a cuerpo: +8, alcance 3 m. Impacto: 15 (3d6 + 5) de daño contundente."],
      ["Tumba de carne (recarga 5-6)|Flesh Entomb (Recharge 5–6)", "Tirada de salvación de Fuerza: CD 16, una criatura que el zombi pueda ver a 9 m o menos. Fallo: 16 (3d10) de daño contundente. Si el objetivo es una criatura Grande o más pequeña, queda sepultado en un montón de carne muerta. Mientras esté sepultado, tiene el estado de apresado, tiene cobertura completa contra ataques y otros efectos del exterior de la carne muerta y sufre 10 (3d6) de daño necrótico al comienzo de cada uno de sus turnos.\n\nEl objetivo puede ser liberado si se destruye la carne muerta (CA 10; 25 PG; inmunidad al daño necrótico, psíquico y de veneno)."],
    ],
    desc: `${ZOMBIES}\n\nCuando una multitud de zombis se enreda de forma inextricable o varios enjambres de miembros de zombi se fusionan, el resultado es un coágulo de zombis: una masa pútrida de carne podrida con una voluntad única.`,
  }),
];
