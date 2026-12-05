// Level-by-level data for Sylphiette: Drow elf warlock of the Fiend, Pact of the
// Blade, Acolyte background. Levels 1–5 follow the character the player already
// built; 6–20 are the guide's recommendations.

import {
  L,
  asBuild,
  modsOf,
  pbFor,
  signed,
  type Ability,
  type Attack,
  type BaseStats,
  type Feature,
  type Gear,
  type Loc,
  type Option,
  type SpellPick,
} from "./common";

export type Stats = BaseStats & {
  slotCount: number;
  slotLevel: number;
  preparedCount: number;
  cantripsKnown: number;
  invocationCount: number;
  attacks: number;
  twoHanded: boolean;
  weaponDie: string;
  blastBeams: number;
  tollDice: number;
  blessingTemp: number;
  luckUses: number;
  hellDice: number;
  avgBlade: number;
  avgBlast: number;
};

const INVOCATIONS_KNOWN = [1, 3, 3, 3, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10];
const PREPARED = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15];

export function getStats(level: number): Stats {
  const pb = pbFor(level);
  const scores: Record<Ability, number> = {
    str: 8,
    dex: level >= 8 ? 15 : 14,
    con: level >= 16 ? 15 : 13,
    int: 13,
    wis: 10,
    cha: level >= 19 ? 21 : level >= 12 ? 20 : level >= 4 ? 18 : 17,
  };
  const mods = modsOf(scores);
  const hp = 8 + 5 * (level - 1) + mods.con * level;

  let ac = 10 + 1 + mods.dex;
  let acNote = L("Armadura de cuero (11 + DES)", "Leather armor (11 + DEX)");
  if (level >= 8 && level < 12) {
    ac = 18;
    acNote = L("Cota de escamas (14 + DES, máx. 2) + escudo, gracias a Moderadamente acorazado", "Scale mail (14 + DEX, max 2) + shield, thanks to Moderately Armored");
  } else if (level >= 12) {
    ac = 19;
    acNote = L("Media armadura (15 + DES, máx. 2) + escudo, sin objetos mágicos", "Half plate (15 + DEX, max 2) + shield, no magic items");
  }

  const slotCount = level === 1 ? 1 : level <= 10 ? 2 : level <= 16 ? 3 : 4;
  const slotLevel = level <= 2 ? 1 : level <= 4 ? 2 : level <= 6 ? 3 : level <= 8 ? 4 : 5;
  const attacks = level >= 12 ? 3 : level >= 5 ? 2 : 1;
  const twoHanded = level < 8;
  const dieAvg = twoHanded ? 5.5 : 4.5;
  const hex = 3.5;
  const blastBeams = level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;
  const avgBlade = attacks * (dieAvg + mods.cha + hex) + (level >= 9 ? 3.5 : 0);
  const avgBlast = blastBeams * (5.5 + (level >= 2 ? mods.cha : 0) + hex);

  return {
    level,
    pb,
    scores,
    mods,
    hp,
    ac,
    acNote,
    initiative: mods.dex,
    speed: L("9 m", "30 ft."),
    passivePerception: 10 + mods.wis + pb,
    spellDc: 8 + pb + mods.cha,
    spellAttack: pb + mods.cha,
    slots: [{ level: slotLevel, count: slotCount }],
    slotCount,
    slotLevel,
    preparedCount: PREPARED[level - 1],
    cantripsKnown: level >= 10 ? 4 : level >= 4 ? 3 : 2,
    invocationCount: INVOCATIONS_KNOWN[level - 1],
    attacks,
    twoHanded,
    weaponDie: twoHanded ? "1d10" : "1d8",
    blastBeams,
    tollDice: blastBeams,
    blessingTemp: level >= 3 ? Math.max(1, mods.cha + level) : 0,
    luckUses: level >= 6 ? mods.cha : 0,
    hellDice: 8,
    avgBlade: Math.round(avgBlade),
    avgBlast: Math.round(avgBlast),
  };
}

const FEATURES: Feature<Stats>[] = [
  // Class
  {
    id: "invocations",
    from: 1,
    source: "class",
    name: L("Invocaciones sobrenaturales", "Eldritch Invocations"),
    desc: (s) =>
      L(
        `Conoces ${s.invocationCount} invocaciones (ver la sección de invocaciones). Cada vez que subes de nivel puedes cambiar una.`,
        `You know ${s.invocationCount} invocations (see the invocations section). Each time you level up you can swap one.`,
      ),
  },
  {
    id: "pact-magic",
    from: 1,
    source: "class",
    name: L("Magia del pacto", "Pact Magic"),
    desc: (s) =>
      L(
        `${s.slotCount} espacio(s) de nivel ${s.slotLevel}: todos tus conjuros se lanzan a ese nivel y los espacios vuelven con un descanso corto. Conoces ${s.cantripsKnown} trucos de brujo y preparas ${s.preparedCount} conjuros. Carisma: CD ${s.spellDc}, ataque de conjuro ${signed(s.spellAttack)}.`,
        `${s.slotCount} level ${s.slotLevel} slot(s): every spell is cast at that level and slots come back on a short rest. You know ${s.cantripsKnown} warlock cantrips and prepare ${s.preparedCount} spells. Charisma: DC ${s.spellDc}, spell attack ${signed(s.spellAttack)}.`,
      ),
  },
  {
    id: "magical-cunning",
    from: 2,
    source: "class",
    name: L("Astucia mágica", "Magical Cunning"),
    desc: (s) =>
      s.level >= 20
        ? L("Rito de 1 minuto: recuperas todos tus espacios de pacto. 1 vez por descanso largo.", "1-minute rite: regain all your Pact Magic slots. Once per long rest.")
        : L(
            `Rito de 1 minuto: recuperas ${Math.ceil(s.slotCount / 2)} espacio(s) gastado(s). 1 vez por descanso largo.`,
            `1-minute rite: regain ${Math.ceil(s.slotCount / 2)} expended slot(s). Once per long rest.`,
          ),
  },
  {
    id: "contact-patron",
    from: 9,
    source: "class",
    name: L("Contactar patrón", "Contact Patron"),
    desc: () =>
      L(
        "Contactar con otro plano siempre preparado; 1 vez por descanso largo lo lanzas gratis para hablar con tu patrón y superas la salvación.",
        "Contact Other Plane always prepared; once per long rest you cast it for free to reach your patron and automatically succeed on the save.",
      ),
  },
  {
    id: "mystic-arcanum",
    from: 11,
    source: "class",
    name: L("Arcanum místico", "Mystic Arcanum"),
    desc: () =>
      L(
        "Un conjuro de nivel 6 (y de 7, 8 y 9 en los niveles 13, 15 y 17) que lanzas 1 vez por descanso largo sin espacio.",
        "A level 6 spell (and level 7, 8 and 9 at levels 13, 15 and 17) you cast once per long rest without a slot.",
      ),
  },
  {
    id: "eldritch-master",
    from: 20,
    source: "class",
    name: L("Maestro sobrenatural", "Eldritch Master"),
    desc: () => L("Astucia mágica te devuelve todos los espacios.", "Magical Cunning restores all your slots."),
  },
  // Subclass
  {
    id: "dark-blessing",
    from: 3,
    source: "subclass",
    name: L("Bendición del oscuro", "Dark One's Blessing"),
    desc: (s) =>
      L(
        `Cuando dejas a un enemigo a 0 PG, o lo hace otra criatura a 3 m o menos de ti, ganas ${s.blessingTemp} PG temporales (CAR + nivel de brujo).`,
        `When you drop an enemy to 0 HP, or another creature does within 10 ft. of you, you gain ${s.blessingTemp} temporary HP (CHA + warlock level).`,
      ),
  },
  {
    id: "fiend-spells",
    from: 3,
    source: "subclass",
    name: L("Conjuros del infernal", "Fiend Spells"),
    desc: () => L("Siempre preparados y no cuentan para tu límite.", "Always prepared, not counting against your limit."),
  },
  {
    id: "dark-luck",
    from: 6,
    source: "subclass",
    name: L("La suerte del oscuro", "Dark One's Own Luck"),
    desc: (s) =>
      L(
        `Suma 1d10 a una prueba de característica o salvación después de ver la tirada. ${s.luckUses} usos por descanso largo.`,
        `Add 1d10 to an ability check or saving throw after seeing the roll. ${s.luckUses} uses per long rest.`,
      ),
  },
  {
    id: "fiendish-resilience",
    from: 10,
    source: "subclass",
    name: L("Resistencia infernal", "Fiendish Resilience"),
    desc: () =>
      L(
        "Tras cada descanso corto o largo, eliges un tipo de daño (menos fuerza) al que tienes resistencia.",
        "After each short or long rest, choose a damage type (other than force) you resist.",
      ),
  },
  {
    id: "hurl-hell",
    from: 14,
    source: "subclass",
    name: L("Arrastrar por el infierno", "Hurl Through Hell"),
    desc: (s) =>
      L(
        `1 vez por turno al acertar un ataque: salvación de Carisma CD ${s.spellDc} o el objetivo desaparece hasta tu siguiente turno, sufre 8d10 psíquico y queda incapacitado. 1 vez por descanso largo, o gastando un espacio de pacto.`,
        `Once per turn when you hit with an attack: DC ${s.spellDc} Charisma save or the target vanishes until your next turn, takes 8d10 psychic and is Incapacitated. Once per long rest, or by spending a Pact Magic slot.`,
      ),
  },
  // Species
  {
    id: "drow",
    from: 1,
    source: "species",
    name: L("Linaje élfico: drow", "Elven Lineage: Drow"),
    desc: (s) =>
      L(
        `Visión en la oscuridad 36 m y el truco Luces danzantes.${s.level >= 3 ? " Nivel 3: Fuego feérico." : ""}${s.level >= 5 ? " Nivel 5: Oscuridad." : ""} Cada conjuro del linaje se lanza 1 vez gratis por descanso largo (también con espacios). Usa Carisma.`,
        `120-ft. darkvision and the Dancing Lights cantrip.${s.level >= 3 ? " Level 3: Faerie Fire." : ""}${s.level >= 5 ? " Level 5: Darkness." : ""} Each lineage spell can be cast once free per long rest (or with slots). Uses Charisma.`,
      ),
  },
  {
    id: "fey-ancestry",
    from: 1,
    source: "species",
    name: L("Linaje feérico", "Fey Ancestry"),
    desc: () => L("Ventaja en las salvaciones para evitar o terminar el estado de hechizado.", "Advantage on saves to avoid or end the Charmed condition."),
  },
  {
    id: "keen-senses",
    from: 1,
    source: "species",
    name: L("Sentidos agudos", "Keen Senses"),
    desc: () => L("Competencia en Percepción.", "Proficiency in Perception."),
  },
  {
    id: "trance",
    from: 1,
    source: "species",
    name: L("Trance", "Trance"),
    desc: () => L("No duermes; terminas un descanso largo en 4 horas de meditación consciente.", "You don't sleep; you finish a long rest in 4 hours of conscious meditation."),
  },
  // Background
  {
    id: "acolyte",
    from: 1,
    source: "background",
    name: L("Trasfondo: Acólito", "Background: Acolyte"),
    desc: () =>
      L(
        "+2 Carisma, +1 Inteligencia. Competencia en Perspicacia y Religión, y con suministros de calígrafo. Dote de origen: Iniciado en la magia (clérigo).",
        "+2 Charisma, +1 Intelligence. Proficiency in Insight and Religion, and with calligrapher's supplies. Origin feat: Magic Initiate (Cleric).",
      ),
  },
  // Feats
  {
    id: "magic-initiate",
    from: 1,
    source: "feat",
    name: L("Iniciado en la magia (clérigo)", "Magic Initiate (Cleric)"),
    desc: () =>
      L(
        "Dos trucos de clérigo (Tañido por los muertos y Guía) y un conjuro de nivel 1 (Palabra de curación) que lanzas gratis 1 vez por descanso largo o con tus espacios. Usa Carisma.",
        "Two cleric cantrips (Toll the Dead and Guidance) and a level 1 spell (Healing Word) you cast free once per long rest or with your slots. Uses Charisma.",
      ),
  },
  {
    id: "shadow-touched",
    from: 4,
    source: "feat",
    name: L("Tocado por las sombras (Influencia sombría)", "Shadow-Touched"),
    desc: () =>
      L(
        "+1 Carisma (17 → 18). Invisibilidad e Infligir heridas siempre preparados; cada uno 1 vez gratis por descanso largo. Es de la Guía de Tasha, no del Manual de 2024: confírmalo con tu DM.",
        "+1 Charisma (17 → 18). Invisibility and Inflict Wounds always prepared; each once free per long rest. It's from Tasha's Cauldron, not the 2024 Player's Handbook: check with your DM.",
      ),
  },
  {
    id: "moderately-armored",
    from: 8,
    source: "feat",
    name: L("Moderadamente acorazado", "Moderately Armored"),
    desc: () =>
      L(
        "+1 Destreza (14 → 15). Armaduras medias y escudos: CA 18 con cota de escamas y escudo. Por fin puedes aguantar en primera línea.",
        "+1 Dexterity (14 → 15). Medium armor and shields: AC 18 with scale mail and a shield. You can finally hold the front line.",
      ),
  },
  {
    id: "asi-12",
    from: 12,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Carisma (18 → 20).", "+2 Charisma (18 → 20)."),
  },
  {
    id: "asi-16",
    from: 16,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Constitución (13 → 15): más PG y concentración.", "+2 Constitution (13 → 15): more HP and concentration."),
  },
  {
    id: "boon-night",
    from: 19,
    source: "feat",
    name: L("Don del espíritu de la noche", "Boon of the Night Spirit"),
    desc: () =>
      L(
        "+1 Carisma (20 → 21). En luz tenue u oscuridad te vuelves invisible con una acción adicional y resistes todo daño salvo psíquico y radiante. Con Oscuridad y Vista del diablo, eres una pesadilla drow.",
        "+1 Charisma (20 → 21). In dim light or darkness you turn invisible as a bonus action and resist all damage except psychic and radiant. With Darkness and Devil's Sight, you're a drow nightmare.",
      ),
  },
];

const INVOCATIONS: Option<Stats>[] = [
  {
    id: "pact-blade",
    from: 1,
    name: L("Pacto del filo", "Pact of the Blade"),
    desc: (s) =>
      L(
        `Acción adicional: conjuras tu arma de pacto (recomendada: espada larga). Atacas y haces daño con Carisma (${signed(s.pb + s.mods.cha)}, +${s.mods.cha}) y el daño puede ser necrótico, psíquico o radiante. Sirve de canalizador.`,
        `Bonus action: conjure your pact weapon (recommended: longsword). Attack and damage use Charisma (${signed(s.pb + s.mods.cha)}, +${s.mods.cha}) and it can deal necrotic, psychic or radiant damage. It works as a spellcasting focus.`,
      ),
  },
  {
    id: "agonizing",
    from: 2,
    name: L("Descarga agónica", "Agonizing Blast"),
    desc: (s) => L(`+${s.mods.cha} al daño de cada rayo de Descarga sobrenatural.`, `+${s.mods.cha} to each Eldritch Blast beam's damage.`),
  },
  {
    id: "eldritch-mind",
    from: 2,
    name: L("Mente sobrenatural", "Eldritch Mind"),
    desc: () => L("Ventaja en las salvaciones de concentración: protege Maleficio e Inmovilizar persona.", "Advantage on concentration saves: protects Hex and Hold Person."),
  },
  {
    id: "fiendish-vigor",
    from: 5,
    name: L("Vigor infernal", "Fiendish Vigor"),
    desc: () =>
      L(
        "Falsa vida sobre ti a voluntad, sin espacio y con el dado al máximo: 12 PG temporales antes de cada combate.",
        "False Life on yourself at will, no slot and maximized: 12 temporary HP before every fight.",
      ),
  },
  {
    id: "thirsting-blade",
    from: 5,
    name: L("Filo sediento", "Thirsting Blade"),
    desc: () => L("Atacas dos veces con tu arma de pacto en la acción de atacar.", "You attack twice with your pact weapon when you take the Attack action."),
  },
  {
    id: "devils-sight",
    from: 7,
    name: L("Vista del diablo", "Devil's Sight"),
    desc: () =>
      L(
        "Ves normalmente en la oscuridad, también la mágica, hasta 36 m. Combinada con tu Oscuridad drow: tú atacas con ventaja y ellos con desventaja.",
        "You see normally in darkness, magical included, out to 120 ft. Combined with your drow Darkness: you attack with advantage and they with disadvantage.",
      ),
  },
  {
    id: "lifedrinker",
    from: 9,
    name: L("Devorador de vida", "Lifedrinker"),
    desc: (s) =>
      L(
        `1 vez por turno al acertar con el arma de pacto: +1d6 necrótico, psíquico o radiante, y puedes gastar un dado de golpe para curarte 1d8 + ${s.mods.con}.`,
        `Once per turn when you hit with your pact weapon: +1d6 necrotic, psychic or radiant, and you can spend a Hit Die to heal 1d8 + ${s.mods.con}.`,
      ),
  },
  {
    id: "devouring-blade",
    from: 12,
    name: L("Hoja devoradora", "Devouring Blade"),
    desc: () => L("Filo sediento te da 3 ataques en lugar de 2.", "Thirsting Blade grants 3 attacks instead of 2."),
  },
  {
    id: "witch-sight",
    from: 15,
    name: L("Visión bruja", "Witch Sight"),
    desc: () => L("Visión verdadera a 9 m.", "Truesight out to 30 feet."),
  },
  {
    id: "repelling",
    from: 18,
    name: L("Descarga ahuyentadora", "Repelling Blast"),
    desc: () => L("Cada rayo de Descarga sobrenatural empuja 3 m.", "Each Eldritch Blast beam pushes 10 ft."),
  },
];

const SPELL_PICKS: SpellPick[] = [
  // Warlock cantrips
  { id: "descarga-sobrenatural", from: 1, group: "cantrip", why: L("Tu ataque a distancia: con Descarga agónica suma Carisma a cada rayo.", "Your ranged attack: with Agonizing Blast it adds Charisma to every beam.") },
  { id: "prestidigitacion", from: 1, group: "cantrip", why: L("Pequeños trucos de utilidad e interpretación.", "Small utility and roleplay tricks.") },
  { id: "ilusion-menor", from: 4, group: "cantrip", why: L("El tercer truco de brujo que te falta: distracciones y cobertura falsa.", "The third warlock cantrip you're missing: distractions and fake cover.") },
  { id: "mano-de-mago", from: 10, group: "cantrip", why: L("Abrir puertas y activar trampas a distancia.", "Open doors and trigger traps from afar.") },
  // Magic Initiate + Shadow-Touched
  { id: "tanido-por-los-muertos", from: 1, group: "feat", why: L("Iniciado en la magia: salvación de Sabiduría, d12 contra heridos.", "Magic Initiate: Wisdom save, d12 against the hurt.") },
  { id: "guia", from: 1, group: "feat", why: L("Iniciado en la magia: +1d4 a una prueba de un aliado. Te falta en la hoja.", "Magic Initiate: +1d4 to an ally's check. Missing from your sheet.") },
  { id: "palabra-de-curacion", from: 1, group: "feat", why: L("Iniciado en la magia: cura a distancia con acción adicional, 1 vez gratis al día. Te falta en la hoja.", "Magic Initiate: bonus-action ranged healing, once free per day. Missing from your sheet.") },
  { id: "invisibilidad", from: 4, group: "feat", why: L("Tocado por las sombras: 1 vez gratis al día. Es de nivel 2, no 1.", "Shadow-Touched: once free per day. It's level 2, not 1.") },
  { id: "infligir-heridas", from: 4, group: "feat", why: L("Tocado por las sombras: 2d10 necrótico por nivel de espacio, 1 vez gratis al día.", "Shadow-Touched: 2d10 necrotic per slot level, once free per day.") },
  // Species
  { id: "luces-danzantes", from: 1, group: "species", why: L("Truco drow: luz controlable para explorar.", "Drow cantrip: controllable light for exploring.") },
  { id: "fuego-feerico", from: 3, group: "species", why: L("Drow nivel 3: ventaja contra los afectados y anula la invisibilidad. Te falta en la hoja.", "Drow level 3: advantage against those affected and cancels invisibility. Missing from your sheet.") },
  { id: "oscuridad", from: 5, group: "species", why: L("Drow nivel 5: esfera de oscuridad mágica. Con Vista del diablo (nivel 7) es letal. Te falta en la hoja.", "Drow level 5: a sphere of magical darkness. Deadly with Devil's Sight (level 7). Missing from your sheet.") },
  // Prepared
  { id: "armadura-de-agathys", from: 1, group: "prepared", why: L("PG temporales y daño de frío a quien te golpee cuerpo a cuerpo. Con espacio de nivel 3: 15 y 15.", "Temp HP and cold damage to whoever hits you in melee. With a level 3 slot: 15 and 15.") },
  { id: "maleficio", from: 1, group: "prepared", why: L("+1d6 necrótico en cada golpe. Tu conjuro base, acción adicional y concentración.", "+1d6 necrotic on every hit. Your staple spell: bonus action, concentration.") },
  { id: "reprension-infernal", from: 2, group: "prepared", why: L("Reacción: devuelves el golpe con fuego.", "Reaction: strike back with fire.") },
  { id: "paso-brumoso", from: 3, group: "prepared", why: L("Teletransporte de 9 m con acción adicional para salir de un apuro.", "Bonus-action 30-ft. teleport to get out of trouble.") },
  { id: "inmovilizar-persona", from: 4, to: 10, group: "prepared", why: L("Paralizado: tus golpes a 1,5 m son críticos. A nivel 3 afecta a 2 humanoides.", "Paralyzed: your hits within 5 ft. are crits. At level 3 it affects 2 humanoids.") },
  { id: "hambre-de-hadar", from: 5, group: "prepared", why: L("Esfera de oscuridad y frío que daña y ralentiza grupos. Es de nivel 3 (no truco) y requiere concentración.", "A sphere of dark cold that damages and slows groups. It's level 3 (not a cantrip) and needs concentration.") },
  { id: "contrahechizo", from: 6, group: "prepared", why: L("Corta el conjuro de un lanzador enemigo.", "Stop an enemy caster's spell.") },
  { id: "puerta-dimensional", from: 7, group: "prepared", why: L("Teletransporte largo para ti y un aliado.", "Long teleport for you and an ally.") },
  { id: "destierro", from: 8, group: "prepared", why: L("Saca de la pelea al enemigo más peligroso.", "Remove the most dangerous enemy from the fight.") },
  { id: "inmovilizar-monstruo", from: 9, group: "prepared", why: L("Como Inmovilizar persona, pero contra cualquier criatura.", "Like Hold Person, but against any creature.") },
  { id: "volar", from: 10, group: "prepared", why: L("Sustituye a Inmovilizar persona: movilidad aérea.", "Replaces Hold Person: aerial mobility.") },
  { id: "disipar-magia", from: 11, group: "prepared", why: L("Termina maldiciones y efectos mágicos.", "Ends curses and magical effects.") },
  { id: "imagen-multiple", from: 13, group: "prepared", why: L("Defensa sin concentración.", "Defense without concentration.") },
  { id: "enganar", from: 15, group: "prepared", why: L("Te vuelves invisible y dejas un doble ilusorio.", "Turn invisible and leave an illusory double.") },
  { id: "circulo-de-teletransportacion", from: 17, group: "prepared", why: L("Viajes rápidos del grupo.", "Fast party travel.") },
  { id: "escudrinar", from: 19, group: "prepared", why: L("Espiar a tus enemigos desde lejos.", "Spy on your enemies from afar.") },
  // Patron
  { id: "manos-ardientes", from: 3, group: "patron", why: L("Cono de fuego contra grupos cercanos. Es de nivel 1.", "Fire cone against nearby groups. Level 1.") },
  { id: "orden-imperiosa", from: 3, group: "patron", why: L("«¡Al suelo!» o «¡Huye!»: control sin concentración.", "\"Grovel!\" or \"Flee!\": control without concentration.") },
  { id: "rayo-abrasador", from: 3, group: "patron", why: L("Tres rayos de fuego (cuatro con espacio de nivel 3). Es de nivel 2, no 1.", "Three fire rays (four with a level 3 slot). It's level 2, not 1.") },
  { id: "sugestion", from: 3, group: "patron", why: L("Convence a alguien de hacer algo razonable durante horas.", "Convince someone to do something reasonable for hours.") },
  { id: "bola-de-fuego", from: 5, group: "patron", why: L("8d6 de fuego en una esfera de 6 m.", "8d6 fire in a 20-ft. sphere.") },
  { id: "nube-apestosa", from: 5, group: "patron", why: L("Los que fallan pierden su acción: control de grupos.", "Those who fail lose their action: crowd control.") },
  { id: "escudo-de-fuego", from: 7, group: "patron", why: L("Quema a quien te golpee cuerpo a cuerpo. Sin concentración.", "Burns whoever hits you in melee. No concentration.") },
  { id: "muro-de-fuego", from: 7, group: "patron", why: L("Divide el campo de batalla.", "Splits the battlefield.") },
  { id: "geas", from: 9, group: "patron", why: L("Un contrato infernal que obliga a cumplir una orden.", "An infernal contract that compels obedience.") },
  { id: "plaga-de-insectos", from: 9, group: "patron", why: L("Enjambre de daño en área.", "Area damage swarm.") },
  // Contact Patron + Arcanum
  { id: "contactar-con-otro-plano", from: 9, group: "arcanum", why: L("Por Contactar patrón: gratis 1 vez al día.", "From Contact Patron: free once a day.") },
  { id: "invocar-infernal", from: 11, group: "arcanum", why: L("Arcanum de nivel 6: un infernal lucha a tu lado.", "Level 6 arcanum: a fiend fights beside you.") },
  { id: "dedo-de-la-muerte", from: 13, group: "arcanum", why: L("Arcanum de nivel 7: 7d8 + 30 necrótico.", "Level 7 arcanum: 7d8 + 30 necrotic.") },
  { id: "dominar-monstruo", from: 15, group: "arcanum", why: L("Arcanum de nivel 8: controla a cualquier criatura.", "Level 8 arcanum: control any creature.") },
  { id: "palabra-de-poder-matar", from: 17, group: "arcanum", why: L("Arcanum de nivel 9: mata a quien tenga 100 PG o menos.", "Level 9 arcanum: kills anything at 100 HP or fewer.") },
];

const GEAR: Gear[] = [
  { id: "leather", from: 1, to: 8, name: L("Armadura de cuero", "Leather armor") },
  { id: "scale", from: 8, to: 12, name: L("Cota de escamas (50 po) y escudo (10 po)", "Scale mail (50 GP) and shield (10 GP)") },
  { id: "half-plate", from: 12, name: L("Media armadura (750 po) y escudo", "Half plate (750 GP) and shield") },
  { id: "weapons", from: 1, name: L("Hoz y 2 dagas (el arma de pacto se conjura)", "Sickle and 2 daggers (the pact weapon is conjured)") },
  { id: "focus", from: 1, name: L("Orbe (canalizador arcano) y libro de saber oculto", "Orb (arcane focus) and book of occult lore") },
  { id: "acolyte", from: 1, name: L("Suministros de calígrafo, libro de oraciones, pergamino, símbolo sagrado y túnica", "Calligrapher's supplies, prayer book, parchment, holy symbol and robe") },
  { id: "pack", from: 1, name: L("Paquete de erudito", "Scholar's pack") },
];

function getAttacks(s: Stats): Attack[] {
  const hit = signed(s.pb + s.mods.cha);
  const blastDmg = s.level >= 2 ? ` + ${s.mods.cha}` : "";
  const list: Attack[] = [
    {
      name: L(`Espada larga de pacto${s.twoHanded ? " (a dos manos)" : ""}`, `Pact longsword${s.twoHanded ? " (two-handed)" : ""}`),
      hit: L(hit, hit),
      damage: L(
        `${s.weaponDie} + ${s.mods.cha} cortante, necrótico, psíquico o radiante${s.level >= 9 ? " (+1d6 Devorador de vida, 1/turno)" : ""}`,
        `${s.weaponDie} + ${s.mods.cha} slashing, necrotic, psychic or radiant${s.level >= 9 ? " (+1d6 Lifedrinker, 1/turn)" : ""}`,
      ),
      notes: L(`${s.attacks} ataque(s) por acción. +1d6 con Maleficio`, `${s.attacks} attack(s) per action. +1d6 with Hex`),
    },
    {
      name: L("Descarga sobrenatural", "Eldritch Blast"),
      hit: L(hit, hit),
      damage: L(`${s.blastBeams} rayo(s) de 1d10${blastDmg} de fuerza`, `${s.blastBeams} beam(s) of 1d10${blastDmg} force`),
      notes: L("Alcance 36 m. +1d6 por rayo con Maleficio", "Range 120 ft. +1d6 per beam with Hex"),
    },
    {
      name: L("Tañido por los muertos", "Toll the Dead"),
      hit: L(`CD ${s.spellDc} (SAB)`, `DC ${s.spellDc} (WIS)`),
      damage: L(`${s.tollDice}d8 necrótico (${s.tollDice}d12 si está herido)`, `${s.tollDice}d8 necrotic (${s.tollDice}d12 if hurt)`),
      notes: L("Alcance 18 m. Contra enemigos con CA alta", "Range 60 ft. Against high-AC enemies"),
    },
    {
      name: L("Daga", "Dagger"),
      hit: L(signed(s.pb + s.mods.dex), signed(s.pb + s.mods.dex)),
      damage: L(`1d4 + ${s.mods.dex} perforante`, `1d4 + ${s.mods.dex} piercing`),
      notes: L("Sutil, arrojadiza 6/18 m. Solo si no tienes el arma de pacto", "Finesse, thrown 20/60 ft. Only without your pact weapon"),
    },
  ];
  return list;
}

const LEVEL_TIPS: Loc[] = [
  L("Maleficio y Descarga sobrenatural desde lejos; la espada de pacto solo si el enemigo llega a ti.", "Hex and Eldritch Blast from range; the pact sword only if enemies reach you."),
  L("Descarga agónica suma Carisma a cada rayo. Mente sobrenatural protege tu concentración.", "Agonizing Blast adds Charisma to every beam. Eldritch Mind protects your concentration."),
  L("Bendición del oscuro: PG temporales cada vez que cae un enemigo cerca. Fuego feérico da ventaja a todo el grupo.", "Dark One's Blessing: temp HP whenever an enemy drops nearby. Faerie Fire gives the whole party advantage."),
  L("Carisma 18: +6 al ataque, CD 14.", "Charisma 18: +6 to hit, DC 14."),
  L("Filo sediento: dos espadazos por turno. Vigor infernal antes de cada pelea: 12 PG temporales gratis.", "Thirsting Blade: two sword hits a turn. Fiendish Vigor before every fight: 12 free temp HP."),
  L("La suerte del oscuro: +1d10 a una salvación que vas a fallar.", "Dark One's Own Luck: +1d10 to a save you're about to fail."),
  L("Vista del diablo + Oscuridad: ves en tu propia oscuridad mágica. Escudo de fuego quema a los que te pegan.", "Devil's Sight + Darkness: you see in your own magical darkness. Fire Shield burns whoever hits you."),
  L("Moderadamente acorazado: cota de escamas y escudo, CA 18.", "Moderately Armored: scale mail and shield, AC 18."),
  L("Devorador de vida: +1d6 y curación con dados de golpe en cada turno.", "Lifedrinker: +1d6 and Hit Die healing every turn."),
  L("Resistencia infernal: elige el daño del enemigo que esperas tras cada descanso.", "Fiendish Resilience: pick the damage type you expect after each rest."),
  L("Tercer espacio de pacto y primer arcanum: Invocar infernal.", "Third pact slot and first arcanum: Summon Fiend."),
  L("Hoja devoradora: tres ataques por turno. Carisma 20.", "Devouring Blade: three attacks a turn. Charisma 20."),
  L("Arcanum de nivel 7: Dedo de la muerte.", "Level 7 arcanum: Finger of Death."),
  L("Arrastrar por el infierno: 8d10 psíquico y el enemigo pierde un turno.", "Hurl Through Hell: 8d10 psychic and the enemy loses a turn."),
  L("Visión bruja: nada se esconde de ti a 9 m.", "Witch Sight: nothing hides from you within 30 ft."),
  L("Constitución 15: más PG y mejor concentración.", "Constitution 15: more HP and better concentration."),
  L("Cuarto espacio de pacto y Palabra de poder matar.", "Fourth pact slot and Power Word Kill."),
  L("Descarga ahuyentadora: empuja a los enemigos dentro de tu Hambre de Hadar.", "Repelling Blast: push enemies into your Hunger of Hadar."),
  L("Don del espíritu de la noche: invisible en la oscuridad con acción adicional.", "Boon of the Night Spirit: invisible in darkness as a bonus action."),
  L("Maestro sobrenatural: recuperas todos los espacios con un rito de 1 minuto.", "Eldritch Master: regain all slots with a 1-minute rite."),
];

export const fiendWarlockBuild = asBuild<Stats>({
  id: "fiend-warlock",
  guideHref: "/fiend-warlock",
  title: L("Hoja interactiva: Sylphiette", "Interactive sheet: Sylphiette"),
  subtitle: L(
    "Elfa drow · Bruja del patrón infernal · Pacto del filo · Acólito",
    "Drow elf · Fiend Patron warlock · Pact of the Blade · Acolyte",
  ),
  hitDie: 8,
  saveProficiencies: ["wis", "cha"] as Ability[],
  skillProficiencies: ["insight", "religion", "perception", "intimidation", "investigation"],
  getStats,
  resources: (s) => [
    {
      label: L("Bendición del oscuro", "Dark One's Blessing"),
      value: s.blessingTemp ? String(s.blessingTemp) : "—",
      sub: s.blessingTemp ? L("PG temp.", "temp HP") : undefined,
    },
    {
      label: L("Suerte del oscuro", "Dark One's Luck"),
      value: s.luckUses ? String(s.luckUses) : "—",
      sub: s.luckUses ? L("usos (+1d10)", "uses (+1d10)") : undefined,
    },
    { label: L("Invocaciones", "Invocations"), value: String(s.invocationCount) },
  ],
  features: FEATURES,
  featureSources: [
    { key: "class", label: L("Bruja", "Warlock") },
    { key: "subclass", label: L("Patrón infernal", "Fiend Patron") },
    { key: "species", label: L("Especie: Elfa drow", "Species: Drow elf") },
    { key: "background", label: L("Trasfondo", "Background") },
    { key: "feat", label: L("Dotes", "Feats") },
  ],
  options: { title: L("Invocaciones sobrenaturales", "Eldritch Invocations"), items: INVOCATIONS },
  spellGroups: [
    { key: "cantrip", label: L("Trucos de brujo", "Warlock cantrips") },
    { key: "prepared", label: L("Conjuros preparados", "Prepared spells") },
    { key: "patron", label: L("Conjuros del infernal (siempre preparados)", "Fiend spells (always prepared)") },
    { key: "species", label: L("Linaje drow (1 vez gratis al día)", "Drow lineage (once free per day)") },
    { key: "feat", label: L("Dotes: Iniciado en la magia y Tocado por las sombras", "Feats: Magic Initiate and Shadow-Touched") },
    { key: "arcanum", label: L("Contactar patrón y Arcanum místico", "Contact Patron and Mystic Arcanum") },
  ],
  spellPicks: SPELL_PICKS,
  gear: GEAR,
  getAttacks,
  damage: (s) => ({
    items: [
      { label: L("Espada de pacto + Maleficio", "Pact sword + Hex"), value: s.avgBlade },
      { label: L("Descarga + Maleficio", "Eldritch Blast + Hex"), value: s.avgBlast },
    ],
    note: L(
      `Medias por turno si aciertan todos los ataques: ${s.attacks} espadazo(s) de ${s.weaponDie} + ${s.mods.cha}${s.level >= 9 ? " y Devorador de vida" : ""}, o ${s.blastBeams} rayo(s) de 1d10${s.level >= 2 ? ` + ${s.mods.cha}` : ""}, con 1d6 de Maleficio en cada golpe`,
      `Per-turn averages if every attack hits: ${s.attacks} sword hit(s) of ${s.weaponDie} + ${s.mods.cha}${s.level >= 9 ? " plus Lifedrinker" : ""}, or ${s.blastBeams} beam(s) of 1d10${s.level >= 2 ? ` + ${s.mods.cha}` : ""}, with Hex's 1d6 on every hit`,
    ),
  }),
  tips: LEVEL_TIPS,
});
