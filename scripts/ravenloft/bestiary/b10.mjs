import { M } from "./_helpers.mjs";

const SWARMS =
  "Hábitat: costa, bosque, pradera, pantano, urbano. Tesoro: ninguno.\n\nParásitos devoradores de carne. Pocos destinos son más espantosos que caer víctima de los enjambres de insectos parásitos o descarnadores que acechan en lugares embrujados y mazmorras malditas.";
const SWARM_TRAIT = ["Enjambre|Swarm", "El enjambre puede ocupar el espacio de otra criatura y viceversa, y puede moverse a través de cualquier abertura lo bastante grande para una criatura Diminuta. El enjambre no puede recuperar puntos de golpe ni obtener puntos de golpe temporales."];
const SWARM = {
  size: "Mediano|Medium", type: "Enjambre de bestias Diminutas|Swarm of Tiny Beasts", al: "Sin alineamiento|Unaligned",
  res: "Contundente, cortante, perforante|Bludgeoning, Piercing, Slashing",
  imm: "Agarrado, apresado, asustado, aturdido, derribado, hechizado, paralizado, petrificado|Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained, Stunned",
};

export default [
  M({
    slug: "strigoi",
    name: "Strigoi|Strigoi",
    size: "Mediano|Medium", type: "Monstruosidad|Monstrosity", al: "Caótico malvado|Chaotic Evil",
    ac: 16, init: "+2 (12)", hp: "52 (7d8 + 21)", speed: "9 m, volando 12 m|30 ft., Fly 40 ft.",
    ab: [17, 14, 16, 11, 17, 10],
    saves: "Fue +5, Des +4|Str +5, Dex +4",
    skills: "Percepción +5, Sigilo +4|Perception +5, Stealth +4",
    res: "Necrótico|Necrotic",
    imm: "Asustado, hechizado|Charmed, Frightened",
    senses: "Visión en la oscuridad 18 m; Percepción pasiva 15|Darkvision 60 ft.; Passive Perception 15",
    lang: "Común|Common",
    cr: "4", pb: "+2",
    traits: [["Telepatía con estirges|Stirge Telepathy", "El strigoi puede controlar mágicamente a las estirges que estén a 36 m o menos de él mediante una telepatía especial."]],
    actions: [
      ["Ataque múltiple|Multiattack", "El strigoi realiza dos ataques de Garra y uno de Probóscide."],
      ["Garra|Claw", "Tirada de ataque cuerpo a cuerpo: +5, alcance 1,5 m. Impacto: 10 (2d6 + 3) de daño cortante."],
      ["Probóscide|Proboscis", "Tirada de ataque cuerpo a cuerpo: +5, alcance 1,5 m. Impacto: 5 (1d4 + 3) de daño perforante más 7 (2d6) de daño necrótico. Los puntos de golpe máximos del objetivo se reducen en una cantidad igual al daño necrótico sufrido, y el strigoi recupera esa misma cantidad de puntos de golpe. Una criatura que caiga a 0 puntos de golpe por este ataque muere y no deja tras de sí más que su piel y su equipo."],
    ],
    bonus: [["Enjambre protector (recarga 6)|Protective Swarm (Recharge 6)", "El strigoi invoca un enjambre de mosquitos sedientos de sangre en una emanación de 3 m que se origina en él, que dura 1 minuto o hasta que termine la concentración del strigoi en él. Siempre que el enjambre entre en el espacio de una criatura o una criatura entre en el enjambre o termine allí su turno, esa criatura queda sometida al siguiente efecto (una criatura solo hace esta tirada una vez por turno, y los strigoi y las estirges no se ven afectados). Tirada de salvación de Constitución: CD 13. Fallo: 3 (1d6) de daño necrótico, y el objetivo tiene el estado de envenenado hasta el final de su siguiente turno."]],
    desc: "Hábitat: desierto, bosque, pradera, colina, montaña, pantano, Infraoscuridad, urbano. Tesoro: ninguno.\n\nChupasangre mutado por la magia. Los strigoi son seres parecidos a los vampiros que recuerdan a terrores mitad humanoides y mitad estirges. De noche, estos depredadores sedientos de sangre buscan humanoides de los que alimentarse, drenan a sus víctimas y dejan tras de sí cadáveres sin sangre. Las estirges y los mosquitos siguen a estos monstruos repulsivos en sus cacerías.",
  }),
  M({
    slug: "enjambre-de-insectos-infestadores",
    name: "Enjambre de insectos infestadores|Swarm of Infesting Insects",
    ...SWARM,
    ac: 13, init: "+2 (12)", hp: "33 (6d8 + 6)", speed: "6 m, trepando 6 m, nadando 6 m|20 ft., Climb 20 ft., Swim 20 ft.",
    ab: [3, 14, 12, 1, 7, 1],
    senses: "Visión ciega 9 m; Percepción pasiva 8|Blindsight 30 ft.; Passive Perception 8",
    cr: "2", pb: "+2",
    traits: [SWARM_TRAIT],
    actions: [["Infestación|Infestation", "Tirada de ataque cuerpo a cuerpo: +4, alcance 1,5 m. Impacto: 12 (4d4 + 2) de daño de veneno, o 7 (2d4 + 2) de daño de veneno si el enjambre está maltrecho, y el objetivo tiene el estado de envenenado. Si el objetivo sigue envenenado de este modo al cabo de 1 hora, queda sometido al siguiente efecto. Tirada de salvación de Constitución: CD 11. Fallo: tira 1d6. Con un 1-2, el objetivo tiene el estado de cegado; con un 3-4, sus puntos de golpe máximos se reducen en 5 (1d10); con un 5-6, gana 1 nivel de cansancio. El efecto dura hasta que termina el estado de envenenado. Éxito: el estado de envenenado termina."]],
    desc: `${SWARMS}\n\nLos enjambres de insectos infestadores invaden presas más grandes y se introducen excavando en el cuerpo de otras criaturas, con resultados variados y espantosos.`,
  }),
  M({
    slug: "enjambre-de-insectos-voraces",
    name: "Enjambre de insectos voraces|Swarm of Ravenous Insects",
    ...SWARM,
    ac: 13, init: "+2 (12)", hp: "39 (6d8 + 12)", speed: "9 m, excavando 9 m, trepando 9 m|30 ft., Burrow 30 ft., Climb 30 ft.",
    ab: [3, 15, 14, 1, 12, 1],
    senses: "Sentido de la vibración 18 m; Percepción pasiva 11|Tremorsense 60 ft.; Passive Perception 11",
    cr: "3", pb: "+2",
    traits: [
      ["Descarnar|Skeletonize", "Si el enjambre empieza su turno en el mismo espacio que un cadáver Grande o más pequeño, el cadáver es destruido y solo quedan lo que llevaba puesto o encima."],
      SWARM_TRAIT,
    ],
    actions: [["Mordiscos voraces|Ravenous Bites", "Tirada de ataque cuerpo a cuerpo: +4, alcance 1,5 m. Impacto: 20 (4d8 + 2) de daño perforante, u 11 (2d8 + 2) de daño perforante si el enjambre está maltrecho, y el objetivo tiene el estado de envenenado durante 1 minuto mientras los insectos se introducen excavando en su interior. El estado termina antes si un conjuro o efecto restablece puntos de golpe al objetivo. Mientras esté envenenado, el objetivo sufre 4 (1d8) de daño perforante al comienzo de cada uno de sus turnos. Una criatura que caiga a 0 puntos de golpe por este daño muere."]],
    desc: `${SWARMS}\n\nLos enjambres de insectos voraces abruman rápidamente a criaturas más grandes. Quienes mueren a manos de estos enjambres son devorados con rapidez y por completo.`,
  }),
];
