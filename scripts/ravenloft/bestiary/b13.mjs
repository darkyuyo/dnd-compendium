import { M } from "./_helpers.mjs";

const TWINS =
  "Investigadoras aventureras de lo paranormal. Las gemelas Gennifer y Laurie Weathermay-Foxgrove son cazadoras de monstruos que se han labrado una reputación de heroínas en el dominio de Mordent, y su fama se extiende a otros dominios. Hijas de la alcaldesa de Mordentshire, Alice Weathermay, las gemelas suelen encontrarse en su hogar, la Casa del Brezo, o en el de su tío adoptivo, el doctor Rudolph van Richten.\n\nEn su juventud, Gennifer y Laurie canalizaron su curiosidad y su tendencia a meterse en líos en resolver misterios locales. Su tío, el célebre cazador de monstruos George Weathermay, regresó a Mordent con su prometida, Natalia Vhorishkova, poco antes del decimosexto cumpleaños de las gemelas. Las gemelas se dieron cuenta de que Natalia manipulaba a su querido tío y acabaron desenmascarándola como una mujer lobo que usaba a George para perseguir a Rudolph van Richten. Después de que las gemelas salvaran a su tío y al doctor de la mujer lobo, George y Rudolph fomentaron los instintos investigadores de las chicas entrenándolas como cazadoras de monstruos.\n\nDesde entonces, Gennifer y Laurie han ayudado a Rudolph en sus investigaciones y en aventuras por toda la Tierra de las Brumas. Cada vez más, las gemelas emprenden su propio camino y se alían con héroes como Ez d'Avenir y Savra Sunstar para resolver misterios y cazar el mal en distintos dominios.";

export default [
  M({
    slug: "gennifer-weathermay-foxgrove",
    name: "Gennifer Weathermay-Foxgrove|Gennifer Weathermay-Foxgrove",
    size: "Mediano|Medium", type: "Humanoide (humano, licántropo)|Humanoid (Human, Lycanthrope)", al: "Legal bueno|Lawful Good",
    ac: 14, init: "+2 (12)", hp: "44 (8d8 + 8)", speed: "9 m|30 ft.",
    ab: [10, 14, 13, 15, 17, 10],
    skills: "Conocimiento arcano +4, Investigación +4, Medicina +5, Sigilo +4|Arcana +4, Investigation +4, Medicine +5, Stealth +4",
    gear: "Bolsa de componentes, daga|Component Pouch, Dagger",
    senses: "Percepción pasiva 13|Passive Perception 13",
    lang: "Común, dracónico, infernal|Common, Draconic, Infernal",
    cr: "3", pb: "+2",
    traits: [["Licantropía reprimida|Suppressed Lycanthropy", "Si cae a 0 puntos de golpe, Gennifer sucumbe a la licantropía. Sus estadísticas se sustituyen por las del perfil de hombre lobo, pero conserva su alineamiento, su personalidad, sus puntuaciones de Inteligencia, Sabiduría y Carisma, sus competencias y los idiomas que conoce. Después revive de inmediato en su forma híbrida con todos sus puntos de golpe."]],
    actions: [
      ["Ataque múltiple|Multiattack", "Gennifer realiza dos ataques, con Daga bendita o Fuego fatuo radiante en cualquier combinación."],
      ["Daga bendita|Blessed Dagger", "Tirada de ataque cuerpo a cuerpo o a distancia: +4, alcance 1,5 m o distancia 6/18 m. Impacto: 4 (1d4 + 2) de daño perforante más 9 (2d8) de daño radiante."],
      ["Fuego fatuo radiante|Radiant Wisp", "Tirada de ataque a distancia: +5, distancia 18 m. Impacto: 14 (2d10 + 3) de daño radiante."],
      ["Guarda esotérica (recarga 6)|Esoteric Ward (Recharge 6)", "Tirada de salvación de Constitución: CD 13, cada criatura en una emanación de 4,5 m que se origine en Gennifer. Fallo: 18 (4d8) de daño radiante. Si el objetivo es un muerto viviente, tiene el estado de aturdido hasta el final de su siguiente turno."],
      ["Lanzamiento de conjuros|Spellcasting", "Gennifer lanza uno de los siguientes conjuros, usando Sabiduría como aptitud mágica (CD de salvación de conjuros 13):\n\nA voluntad: Luz, Reparar\n1/día cada uno: Círculo mágico, Localizar animales o plantas, Protección contra veneno"],
    ],
    bonus: [["Ayuda oculta (2/día)|Occult Aid (2/Day)", "Gennifer lanza Palabra de curación, usando la misma aptitud mágica que en Lanzamiento de conjuros."]],
    desc: `${TWINS}\n\nGennifer aprendió de Rudolph van Richten diversas prácticas medicinales y espirituales, tanto tradicionales como esotéricas. Ha estudiado a fondo la licantropía para ayudarse a sí misma y a su hermana a perseguir a Natalia Vhorishkova, que sigue en libertad. En secreto, Gennifer teme haber sido infectada de licantropía tras su encuentro con Natalia. Aún no ha mostrado signos de la maldición, pero toma un medicamento de su propia invención para evitar transformaciones no deseadas. Gennifer investiga discretamente la licantropía en busca de curas medicinales.`,
  }),
  M({
    slug: "laurie-weathermay-foxgrove",
    name: "Laurie Weathermay-Foxgrove|Laurie Weathermay-Foxgrove",
    size: "Mediano|Medium", type: "Humanoide (humano)|Humanoid (Human)", al: "Legal bueno|Lawful Good",
    ac: 16, init: "+1 (11)", hp: "65 (10d8 + 20)", speed: "9 m|30 ft.",
    ab: [17, 13, 15, 10, 14, 10],
    skills: "Atletismo +5, Investigación +2, Percepción +4|Athletics +5, Investigation +2, Perception +4",
    gear: "Cota de malla, Gasa (espada larga +1)|Chain Mail, Gossamer (+1 Longsword)",
    senses: "Percepción pasiva 14|Passive Perception 14",
    lang: "Común, élfico|Common, Elvish",
    cr: "3", pb: "+2",
    actions: [
      ["Ataque múltiple|Multiattack", "Laurie realiza dos ataques, con Gasa o Ballesta ligera en cualquier combinación."],
      ["Gasa|Gossamer", "Tirada de ataque cuerpo a cuerpo: +6, alcance 1,5 m. Impacto: 8 (1d8 + 4) de daño cortante más 3 (1d6) de daño radiante."],
      ["Ballesta ligera|Light Crossbow", "Tirada de ataque a distancia: +3, distancia 24/96 m. Impacto: 10 (2d8 + 1) de daño cortante más 3 (1d6) de daño radiante."],
    ],
    reactions: [["Desviar golpe|Deflect Blow", "Desencadenante: una tirada de ataque impacta a Laurie o a una criatura que pueda ver a 1,5 m o menos. Respuesta: el daño del ataque desencadenante se reduce en 5 (1d10)."]],
    desc: `${TWINS}\n\nLaurie aprendió las artes del combate de su tío George y se entrenó en técnicas para combatir a los muertos inquietos. Rara vez viaja sin sus compañeros caninos, Joan y Tirran, los cachorros ya crecidos de los sabuesos de su tío. También empuña la espada mágica de su tío, Gasa, que según la leyenda familiar contiene el alma de un heroico antepasado Weathermay. Laurie sospecha que Gennifer le oculta algo, pero no quiere entrometerse en los secretos de su hermana.`,
  }),
  M({
    slug: "hombre-cuervo",
    name: "Hombre cuervo|Wereraven",
    size: "Mediano o Pequeño|Medium or Small", type: "Monstruosidad (licántropo)|Monstrosity (Lycanthrope)", al: "Neutral bueno|Neutral Good",
    ac: 12, init: "+2 (12)", hp: "54 (12d8)", speed: "9 m, volando 15 m (solo en forma de cuervo o híbrida)|30 ft., Fly 50 ft. (raven or hybrid form only)",
    ab: [10, 15, 11, 13, 15, 14],
    skills: "Perspicacia +4, Percepción +6|Insight +4, Perception +6",
    gear: "Arco corto|Shortbow",
    senses: "Percepción pasiva 16|Passive Perception 16",
    lang: "Común y otro idioma|Common plus one other language",
    cr: "2", pb: "+2",
    traits: [["Imitación|Mimicry", "El hombre cuervo puede imitar voces y sonidos de animales. Una criatura que oiga la imitación solo puede saber que lo es si supera una prueba de Sabiduría (Perspicacia) CD 12."]],
    actions: [
      ["Ataque múltiple|Multiattack", "El hombre cuervo realiza dos ataques, con Arañazo o Arco corto en cualquier combinación. Puede sustituir un ataque por un ataque de Pico."],
      ["Pico (solo en forma de cuervo o híbrida)|Beak (Raven or Hybrid Form Only)", "Tirada de ataque cuerpo a cuerpo: +4, alcance 1,5 m. Impacto: 11 (2d8 + 2) de daño perforante. Si el objetivo es un humanoide, queda sometido al siguiente efecto. Tirada de salvación de Constitución: CD 10. Fallo: el objetivo queda maldito. Si el objetivo maldito cae a 0 puntos de golpe, en su lugar se convierte en un hombre cuervo bajo el control del DM y tiene 10 puntos de golpe. Éxito: el objetivo es inmune a la maldición de este hombre cuervo durante 24 horas."],
      ["Arañazo|Scratch", "Tirada de ataque cuerpo a cuerpo: +4, alcance 1,5 m. Impacto: 7 (2d4 + 2) de daño cortante."],
      ["Arco corto (solo en forma humanoide o híbrida)|Shortbow (Humanoid or Hybrid Form Only)", "Tirada de ataque a distancia: +4, distancia 24/96 m. Impacto: 9 (2d6 + 2) de daño perforante."],
    ],
    bonus: [["Cambiar de forma|Shape-Shift", "El hombre cuervo se transforma en un híbrido Mediano de cuervo y humanoide o en un cuervo Pequeño, o recupera su forma humanoide verdadera. Sus estadísticas de juego, salvo el tamaño, son las mismas en todas las formas. El equipo que lleve puesto o encima no se transforma."]],
    desc: "Hábitat: bosque, urbano. Tesoro: individual.\n\nCambiaformas ominoso. Los hombres cuervo son licántropos reservados y cautelosos que buscan integrarse en la sociedad y combatir el mal con sutileza. Para evitar las garras de las fuerzas malvadas que se les oponen y proteger a sus seres queridos, ocultan su identidad y rara vez revelan sus formas híbridas. Aun así, persisten los cuentos populares sobre figuras inquietantes con alas de cuervo que aparecen antes de los desastres, comparten profecías misteriosas y ayudan a víctimas desdichadas. En cierto modo, esas historias son ciertas, pues el mal persigue a los hombres cuervo allá donde van.\n\nComo el mal suele viajar en manada, los hombres cuervo se agrupan para combatir esas amenazas. Se reúnen en nidos de difícil acceso dentro de los asentamientos urbanos o justo a las afueras, como lo alto de campanarios, faros o árboles antiguos. Los grupos de hombres cuervo suelen estar poco organizados, ya que sus miembros comprenden la importancia del anonimato.\n\nLos Guardianes de la Pluma (descritos en el capítulo 3) son un ejemplo de sociedad secreta de hombres cuervo que se oponen al mal.",
  }),
];
