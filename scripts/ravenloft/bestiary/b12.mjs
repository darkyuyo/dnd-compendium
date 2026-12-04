import { M } from "./_helpers.mjs";

const VAMPIRES =
  "Hábitat: Infraoscuridad, urbano. Tesoro: cualquiera.\n\nBebedores de vida monstruosos. Horribles variedades de vampiros bebedores de sangre extienden su maldad por los Dominios del Terror.";
const SPIDER = ["Trepar cual arácnido|Spider Climb", "Puede trepar por superficies difíciles, incluso por los techos, sin necesidad de hacer una prueba de característica."];
const SUN = ["Hipersensibilidad a la luz solar|Sunlight Hypersensitivity", "Sufre 20 de daño radiante si empieza su turno bajo la luz del sol. Mientras esté bajo la luz del sol, tiene desventaja en las tiradas de ataque y las pruebas de característica."];

export default [
  M({
    slug: "vampiro-nosferatu",
    name: "Vampiro nosferatu|Vampire Nosferatu",
    size: "Mediano o Pequeño|Medium or Small", type: "Muerto viviente|Undead", al: "Caótico malvado|Chaotic Evil",
    ac: 16, init: "+7 (17)", hp: "85 (9d8 + 45)", speed: "12 m, trepando 12 m|40 ft., Climb 40 ft.",
    ab: [20, 18, 21, 6, 17, 14],
    saves: "Des +7, Con +8, Sab +6|Dex +7, Con +8, Wis +6",
    skills: "Percepción +6, Sigilo +10|Perception +6, Stealth +10",
    res: "Necrótico|Necrotic",
    imm: "Veneno; asustado, cansancio, envenenado, hechizado|Poison; Charmed, Exhaustion, Frightened, Poisoned",
    senses: "Visión en la oscuridad 36 m; Percepción pasiva 16|Darkvision 120 ft.; Passive Perception 16",
    lang: "Común y otro idioma|Common plus one other language",
    cr: "8", pb: "+3",
    traits: [
      ["Frenesí sanguinario|Blood Frenzy", "El nosferatu tiene ventaja en las tiradas de ataque contra cualquier criatura a la que le falte algún punto de golpe."],
      ["Regeneración|Regeneration", "El nosferatu recupera 10 puntos de golpe al comienzo de cada uno de sus turnos si tiene al menos 1 punto de golpe. Si sufre daño radiante, este rasgo no funciona en su siguiente turno."],
      SPIDER, SUN,
    ],
    actions: [
      ["Ataque múltiple|Multiattack", "El nosferatu realiza un ataque de Mordisco y dos de Garra."],
      ["Mordisco|Bite", "Tirada de ataque cuerpo a cuerpo: +8, alcance 1,5 m. Impacto: 9 (1d8 + 5) de daño perforante más 11 (2d10) de daño necrótico. Los puntos de golpe máximos del objetivo se reducen en una cantidad igual al daño necrótico sufrido, y el nosferatu recupera esa misma cantidad de puntos de golpe."],
      ["Garra|Claw", "Tirada de ataque cuerpo a cuerpo: +8, alcance 1,5 m. Impacto: 9 (1d8 + 5) de daño cortante."],
      ["Vómito de sangre (recarga 5-6)|Blood Spew (Recharge 5–6)", "Tirada de salvación de Constitución: CD 16, cada criatura en un cono de 4,5 m. Fallo: 27 (6d8) de daño necrótico, y la criatura no puede recuperar puntos de golpe durante 1 minuto. Éxito: solo la mitad del daño."],
    ],
    reactions: [["Tajo sediento de sangre|Bloodthirsty Slash", "Desencadenante: una criatura maltrecha que el nosferatu pueda ver a 12 m o menos sufre daño. Respuesta: el nosferatu se mueve hasta su velocidad sin provocar ataques de oportunidad y realiza un ataque de Garra contra la criatura desencadenante."]],
    desc: `${VAMPIRES}\n\nLos nosferatu son cazadores salvajes y feroces malditos con una rama primigenia de la maldición del vampirismo. Estos depredadores voraces y sin elegancia acechan en la noche, buscando desesperadamente sangre y las comodidades de la vida que apenas recuerdan.\n\nLos nosferatu se alimentan de cualquier cosa que tenga sangre. Montones de ratas mutiladas, establos convertidos en mataderos y campos cubiertos de ganado masacrado pueden delatar la presencia de un nosferatu. Acechan en lugares olvidados y libres de vivos, como cuevas osarias, ruinas malditas y túmulos profanados.\n\nDurante unos momentos tras alimentarse, los nosferatu recuperan la lucidez suficiente para recordar destellos de sus vidas pasadas. Aun así, incluso en esos momentos siguen siendo intrigantes embusteros.`,
  }),
  M({
    slug: "azotamentes-vampiro",
    name: "Azotamentes vampiro|Vampire Mind Flayer",
    size: "Mediano|Medium", type: "Muerto viviente|Undead", al: "Caótico malvado|Chaotic Evil",
    ac: 15, init: "+4 (14)", hp: "85 (10d8 + 40)", speed: "9 m, trepando 9 m|30 ft., Climb 30 ft.",
    ab: [18, 18, 18, 5, 15, 18],
    saves: "Des +7, Sab +5, Car +7|Dex +7, Wis +5, Cha +7",
    skills: "Percepción +5, Sigilo +7|Perception +5, Stealth +7",
    res: "Necrótico, psíquico|Necrotic, Psychic",
    imm: "Veneno; asustado, cansancio, envenenado, hechizado|Poison; Charmed, Exhaustion, Frightened, Poisoned",
    senses: "Visión en la oscuridad 36 m; Percepción pasiva 15|Darkvision 120 ft.; Passive Perception 15",
    lang: "Entiende el habla profunda, pero no puede hablar|Understands Deep Speech but can't speak",
    cr: "5", pb: "+3",
    traits: [SPIDER, SUN],
    actions: [
      ["Ataque múltiple|Multiattack", "El azotamentes realiza dos ataques de Garra, o uno de Garra y uno de Tentáculos, y usa Estallido mental si está disponible."],
      ["Garra|Claw", "Tirada de ataque cuerpo a cuerpo: +7, alcance 1,5 m. Impacto: 8 (1d8 + 4) de daño cortante más 10 (3d6) de daño necrótico."],
      ["Tentáculos|Tentacles", "Tirada de ataque cuerpo a cuerpo: +7, alcance 1,5 m. Impacto: 11 (2d6 + 4) de daño perforante. Si el objetivo es una criatura Mediana o más pequeña, tiene el estado de agarrado (CD 14 para escapar)."],
      ["Beber sapiencia|Drink Sapience", "Tirada de salvación de Sabiduría: CD 15, una criatura a la que el azotamentes esté agarrando. Fallo: 21 (6d6) de daño psíquico, y la criatura gana 1 nivel de cansancio. Los puntos de golpe máximos del objetivo se reducen en una cantidad igual al daño psíquico sufrido, y el azotamentes recupera esa misma cantidad de puntos de golpe."],
      ["Estallido mental (recarga 5-6)|Mind Burst (Recharge 5–6)", "Tirada de salvación de Inteligencia: CD 15, cada criatura en una emanación de 9 m que se origine en el azotamentes. Fallo: el objetivo tiene el estado de incapacitado y repite la tirada al final de cada uno de sus turnos; el efecto termina si la supera. Al cabo de 1 minuto, la supera automáticamente."],
    ],
    desc: `${VAMPIRES}\n\nLos azotamentes vampiro proceden del dominio alienígena de Bluetspur (consulta «Otros Dominios del Terror» en el capítulo 2). En su búsqueda de una cura para su cerebro antiguo degenerado, los ilícidos de ese reino intentaron experimentos radicales. El resultado fueron renacuajos de azotamentes infectados de vampirismo. Estos terrores se convirtieron en azotamentes adultos capaces de cosechar sustento psíquico de las mentes inteligentes. Tras alimentarse de energías psiónicas, los azotamentes vampiro regresan a Bluetspur y son reabsorbidos por el cerebro antiguo, liberando las esencias psiónicas robadas en una salmuera de hormonas.\n\nLos azotamentes vampiro son criaturas bestiales que carecen de control sobre sus capacidades psíquicas. En lugar de explosiones mentales concentradas, desatan oleadas de sensaciones nauseabundas que perturban la mente. Usan sus tentáculos, cubiertos de púas crueles, para drenar la energía mental de sus víctimas.\n\nLos azotamentes detestan a los azotamentes vampiro y los consideran abominaciones. Aun así, recurren a sus deformados hermanos en empresas desesperadas, como preservar el cerebro antiguo de Bluetspur.`,
  }),
  M({
    slug: "figura-de-cera",
    name: "Figura de cera|Waxwork",
    size: "Mediano o Pequeño|Medium or Small", type: "Autómata|Construct", al: "Neutral malvado|Neutral Evil",
    ac: 14, init: "+1 (11)", hp: "52 (7d8 + 21)", speed: "9 m|30 ft.",
    ab: [17, 13, 16, 1, 10, 1],
    res: "Contundente, cortante, perforante|Bludgeoning, Piercing, Slashing",
    vul: "Fuego|Fire",
    imm: "Psíquico, veneno; asustado, aturdido, cansancio, cegado, ensordecido, envenenado, hechizado, inconsciente, paralizado, petrificado|Poison, Psychic; Blinded, Charmed, Deafened, Exhaustion, Frightened, Paralyzed, Petrified, Poisoned, Stunned, Unconscious",
    senses: "Visión ciega 9 m; Percepción pasiva 10|Blindsight 30 ft.; Passive Perception 10",
    lang: "Entiende el común, pero no puede hablar|Understands Common but can't speak",
    cr: "3", pb: "+2",
    traits: [["Fundible|Meltable", "Si la figura de cera sufre daño de fuego, hasta el final de su siguiente turno su velocidad se reduce en 6 m y tiene desventaja en las tiradas de salvación."]],
    actions: [
      ["Ataque múltiple|Multiattack", "La figura de cera realiza dos ataques de Cuchillo de escultor."],
      ["Cuchillo de escultor|Sculpting Knife", "Tirada de ataque cuerpo a cuerpo: +5, alcance 1,5 m. Impacto: 10 (2d6 + 3) de daño cortante."],
      ["Lanzamiento de cera|Wax Lob", "Tirada de ataque a distancia: +5, distancia 6/18 m. Impacto: 8 (2d4 + 3) de daño contundente, y la velocidad del objetivo se reduce en 3 m hasta el final de su siguiente turno."],
    ],
    bonus: [["Cambiar de forma|Shape-Shift", "La figura de cera se transforma en un humanoide de su tamaño o recupera su forma verdadera. Sus estadísticas de juego son las mismas en todas las formas. El equipo que lleve puesto o encima no se transforma."]],
    desc: "Hábitat: urbano. Tesoro: utensilios.\n\nSustituto asesino de cera. Esculturas humanoides realistas que cobran vida, las figuras de cera buscan matar y sustituir a aquellos a quienes se parecen. Normalmente creen que son los seres vivos originales y no sus duplicados. Cualquier figura de cera a la que se confronte con pruebas de su verdadera naturaleza monta en cólera hasta que ella o su doble son destruidos.\n\nEn raras ocasiones, una figura de cera puede vivir como si fuera una persona. Estos individuos suelen ser insensibles y vanidosos. Algunos buscan crear más figuras de cera para sustituir a más personas.",
  }),
];
