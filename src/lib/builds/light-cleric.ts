// Level-by-level data for Morgoth: Tiefling (Chthonic legacy) cleric of the
// Light Domain, Hermit background, Protector divine order. Levels 1–5 follow the
// character the player already built; 6–20 are the guide's recommendations.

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
  type SpellPick,
} from "./common";

export type Stats = BaseStats & {
  preparedCount: number;
  cantripsKnown: number;
  channelUses: number;
  sparkDice: number;
  flareUses: number;
  searDice: number;
  cantripDice: number;
  potent: boolean;
  sgDice: number;
  weapon: Loc;
  weaponDie: string;
  inspiringTemp: number;
};

const PREPARED = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];

// Full-caster slot table, index = character level - 1, values = slots per level 1..9.
const SLOTS: number[][] = [
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

export function getStats(level: number): Stats {
  const pb = pbFor(level);
  const scores: Record<Ability, number> = {
    str: level >= 16 ? 15 : 14,
    dex: 8,
    con: level >= 16 ? 15 : 14,
    int: 10,
    wis: level >= 19 ? 21 : level >= 12 ? 20 : level >= 8 ? 18 : level >= 4 ? 17 : 16,
    cha: 12,
  };
  const mods = modsOf(scores);
  const hp = 8 + mods.con + (level - 1) * (5 + mods.con);

  let ac = 14;
  let acNote = L("Camisa de malla (13 + DES) + escudo", "Chain shirt (13 + DEX) + shield");
  if (level >= 5 && level < 16) {
    ac = 18;
    acNote = L("Cota de malla (16) + escudo", "Chain mail (16) + shield");
  } else if (level >= 16) {
    ac = 20;
    acNote = L("Armadura de placas (18) + escudo, sin objetos mágicos", "Plate armor (18) + shield, no magic items");
  }

  const slots = SLOTS[level - 1].map((count, i) => ({ level: i + 1, count }));
  const maxSlot = slots.length;
  const cantripDice = level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;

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
    passivePerception: 10 + mods.wis,
    spellDc: 8 + pb + mods.wis,
    spellAttack: pb + mods.wis,
    slots,
    preparedCount: PREPARED[level - 1],
    cantripsKnown: level >= 10 ? 5 : level >= 4 ? 4 : 3,
    channelUses: level >= 18 ? 4 : level >= 6 ? 3 : level >= 2 ? 2 : 0,
    sparkDice: level >= 18 ? 4 : level >= 13 ? 3 : level >= 7 ? 2 : 1,
    flareUses: level >= 3 ? mods.wis : 0,
    searDice: level >= 5 ? mods.wis : 0,
    cantripDice,
    potent: level >= 7,
    sgDice: level >= 5 ? Math.min(maxSlot, 5) : 0,
    weapon: level >= 5 ? L("Martillo de guerra", "Warhammer") : L("Maza", "Mace"),
    weaponDie: level >= 5 ? "1d8" : "1d6",
    inspiringTemp: level >= 4 ? level + mods.wis : 0,
  };
}

const FEATURES: Feature<Stats>[] = [
  // Class
  {
    id: "spellcasting",
    from: 1,
    source: "class",
    name: L("Lanzamiento de conjuros", "Spellcasting"),
    desc: (s) =>
      L(
        `Sabiduría es tu aptitud mágica: CD ${s.spellDc}, ataque de conjuro ${signed(s.spellAttack)}. Conoces ${s.cantripsKnown} trucos de clérigo y preparas ${s.preparedCount} conjuros; puedes cambiar la lista entera tras cada descanso largo. Tu símbolo sagrado (en el escudo) es tu canalizador.`,
        `Wisdom is your spellcasting ability: DC ${s.spellDc}, spell attack ${signed(s.spellAttack)}. You know ${s.cantripsKnown} cleric cantrips and prepare ${s.preparedCount} spells; you can change the whole list after each long rest. Your holy symbol (on the shield) is your focus.`,
      ),
  },
  {
    id: "divine-order",
    from: 1,
    source: "class",
    name: L("Orden divina: Protector", "Divine Order: Protector"),
    desc: () =>
      L(
        "Entrenamiento con armaduras pesadas y competencia con armas marciales. Te permite llevar cota de malla y un arma de 1d8.",
        "Heavy armor training and martial weapon proficiency. Lets you wear chain mail and use a 1d8 weapon.",
      ),
  },
  {
    id: "channel-divinity",
    from: 2,
    source: "class",
    name: L("Canalizar divinidad", "Channel Divinity"),
    desc: (s) =>
      L(
        `${s.channelUses} usos; recuperas 1 en descanso corto y todos en largo. Chispa divina: ${s.sparkDice}d8 + ${s.mods.wis} de curación, o daño necrótico/radiante (salvación de Constitución CD ${s.spellDc}, mitad si la supera), a 9 m. Expulsar muertos vivientes: los muertos vivientes a 9 m hacen una salvación de Sabiduría o quedan asustados e incapacitados 1 minuto.`,
        `${s.channelUses} uses; regain 1 on a short rest and all on a long rest. Divine Spark: ${s.sparkDice}d8 + ${s.mods.wis} healing, or necrotic/radiant damage (DC ${s.spellDc} Constitution save for half), within 30 ft. Turn Undead: undead within 30 ft. make a Wisdom save or are Frightened and Incapacitated for 1 minute.`,
      ),
  },
  {
    id: "sear-undead",
    from: 5,
    source: "class",
    name: L("Abrasar muertos vivientes", "Sear Undead"),
    desc: (s) =>
      L(
        `Al usar Expulsar muertos vivientes, los que fallen la salvación sufren ${s.searDice}d8 de daño radiante.`,
        `When you use Turn Undead, those that fail the save take ${s.searDice}d8 radiant damage.`,
      ),
  },
  {
    id: "blessed-strikes",
    from: 7,
    source: "class",
    name: L("Golpes benditos: Lanzamiento potente", "Blessed Strikes: Potent Spellcasting"),
    desc: (s) =>
      L(
        `Sumas tu Sabiduría (+${s.mods.wis}) al daño de tus trucos de clérigo. Mejor que Golpe divino porque tu daño viene de trucos y conjuros, no del martillo.`,
        `Add your Wisdom (+${s.mods.wis}) to the damage of your cleric cantrips. Better than Divine Strike because your damage comes from cantrips and spells, not the hammer.`,
      ),
  },
  {
    id: "divine-intervention",
    from: 10,
    source: "class",
    name: L("Intercesión divina", "Divine Intervention"),
    desc: () =>
      L(
        "Una vez por descanso largo, como acción de magia, lanzas cualquier conjuro de clérigo de nivel 5 o inferior sin gastar espacio ni componentes materiales (por ejemplo, Alzar a los muertos sin el diamante).",
        "Once per long rest, as a Magic action, cast any cleric spell of level 5 or lower without a slot or material components (for example, Raise Dead without the diamond).",
      ),
  },
  {
    id: "improved-blessed-strikes",
    from: 14,
    source: "class",
    name: L("Golpes benditos mejorados", "Improved Blessed Strikes"),
    desc: (s) =>
      L(
        `Cuando haces daño con un truco de clérigo, tú u otra criatura a 18 m ganáis ${2 * s.mods.wis} PG temporales.`,
        `When you deal damage with a cleric cantrip, you or another creature within 60 ft. gain ${2 * s.mods.wis} temporary HP.`,
      ),
  },
  {
    id: "greater-intervention",
    from: 20,
    source: "class",
    name: L("Intercesión divina mayor", "Greater Divine Intervention"),
    desc: () =>
      L(
        "Con Intercesión divina puedes lanzar Deseo. Si lo haces, no puedes volver a usar Intercesión divina hasta terminar 2d4 descansos largos.",
        "Divine Intervention can cast Wish. If you do, you can't use Divine Intervention again until you finish 2d4 long rests.",
      ),
  },
  // Subclass
  {
    id: "domain-spells",
    from: 3,
    source: "subclass",
    name: L("Conjuros del dominio de la luz", "Light Domain Spells"),
    desc: () =>
      L(
        "Siempre preparados y sin contar para tu límite: fuego y luz para castigar a quien acecha en la oscuridad.",
        "Always prepared, not counting against your limit: fire and light to punish what lurks in the dark.",
      ),
  },
  {
    id: "radiance-dawn",
    from: 3,
    source: "subclass",
    name: L("Resplandor del amanecer", "Radiance of the Dawn"),
    desc: (s) =>
      L(
        `Canalizar divinidad, acción de magia: disipas la oscuridad mágica a 9 m y las criaturas que elijas hacen una salvación de Constitución CD ${s.spellDc}: 2d10 + ${s.level} radiante (mitad si la superan).`,
        `Channel Divinity, Magic action: dispel magical darkness within 30 ft., and creatures you choose make a DC ${s.spellDc} Constitution save: 2d10 + ${s.level} radiant (half on a success).`,
      ),
  },
  {
    id: "warding-flare",
    from: 3,
    source: "subclass",
    name: L("Fulgor protector", "Warding Flare"),
    desc: (s) =>
      L(
        `Reacción: cuando una criatura que ves a 9 m o menos hace una tirada de ataque, le impones desventaja. ${s.flareUses} usos por descanso largo${s.level >= 6 ? " (y corto)" : ""}.`,
        `Reaction: when a creature you can see within 30 ft. makes an attack roll, impose disadvantage on it. ${s.flareUses} uses per long rest${s.level >= 6 ? " (and short rest)" : ""}.`,
      ),
  },
  {
    id: "improved-flare",
    from: 6,
    source: "subclass",
    name: L("Fulgor protector mejorado", "Improved Warding Flare"),
    desc: (s) =>
      L(
        `Recuperas Fulgor protector también en descansos cortos, y el objetivo del ataque gana 2d6 + ${s.mods.wis} PG temporales.`,
        `You also regain Warding Flare on short rests, and the attack's target gains 2d6 + ${s.mods.wis} temporary HP.`,
      ),
  },
  {
    id: "corona",
    from: 17,
    source: "subclass",
    name: L("Halo de luz", "Corona of Light"),
    desc: (s) =>
      L(
        `Acción de magia, 1 minuto: luz solar a 18 m. Los enemigos en ella tienen desventaja en las salvaciones contra Resplandor del amanecer y los conjuros de fuego o radiantes. ${s.mods.wis} usos por descanso largo.`,
        `Magic action, 1 minute: sunlight out to 60 ft. Enemies in it have disadvantage on saves against Radiance of the Dawn and fire or radiant spells. ${s.mods.wis} uses per long rest.`,
      ),
  },
  // Species
  {
    id: "chthonic",
    from: 1,
    source: "species",
    name: L("Legado infernal: ctónico", "Fiendish Legacy: Chthonic"),
    desc: (s) =>
      L(
        `Resistencia al daño necrótico y el truco Toque helado.${s.level >= 3 ? " Nivel 3: Falsa vida." : ""}${s.level >= 5 ? " Nivel 5: Rayo debilitador." : ""} Cada conjuro del legado se lanza 1 vez por descanso largo sin espacio (usa Sabiduría).`,
        `Necrotic resistance and the Chill Touch cantrip.${s.level >= 3 ? " Level 3: False Life." : ""}${s.level >= 5 ? " Level 5: Ray of Enfeeblement." : ""} Each legacy spell can be cast once per long rest without a slot (uses Wisdom).`,
      ),
  },
  {
    id: "presence",
    from: 1,
    source: "species",
    name: L("Presencia sobrenatural", "Otherworldly Presence"),
    desc: () => L("Conoces el truco Taumaturgia.", "You know the Thaumaturgy cantrip."),
  },
  {
    id: "darkvision",
    from: 1,
    source: "species",
    name: L("Visión en la oscuridad", "Darkvision"),
    desc: () => L("18 m.", "60 feet."),
  },
  // Background
  {
    id: "hermit",
    from: 1,
    source: "background",
    name: L("Trasfondo: Ermitaño", "Background: Hermit"),
    desc: () =>
      L(
        "Competencia en Medicina y Religión, y con útiles de herborista. Dote de origen: Sanador.",
        "Proficiency in Medicine and Religion, and with an herbalism kit. Origin feat: Healer.",
      ),
  },
  // Feats
  {
    id: "healer",
    from: 1,
    source: "feat",
    name: L("Sanador", "Healer"),
    desc: (s) =>
      L(
        `Médico de batalla: con un kit de sanador, como acción, una criatura a 1,5 m gasta un dado de golpe y recupera el resultado + ${s.pb}. Además, repites los 1 en los dados de curación.`,
        `Battle Medic: with a healer's kit, as an action, a creature within 5 ft. spends a Hit Die and regains the roll + ${s.pb}. Also, you reroll 1s on healing dice.`,
      ),
  },
  {
    id: "inspiring-leader",
    from: 4,
    source: "feat",
    name: L("Líder inspirador", "Inspiring Leader"),
    desc: (s) =>
      L(
        `+1 Sabiduría (16 → 17). Tras un descanso corto o largo, un sermón da ${s.inspiringTemp} PG temporales a hasta 6 aliados (tú incluido) a 9 m.`,
        `+1 Wisdom (16 → 17). After a short or long rest, a sermon gives ${s.inspiringTemp} temporary HP to up to 6 allies (you included) within 30 ft.`,
      ),
  },
  {
    id: "war-caster",
    from: 8,
    source: "feat",
    name: L("Lanzador en combate", "War Caster"),
    desc: () =>
      L(
        "+1 Sabiduría (17 → 18). Ventaja en salvaciones de concentración (protege Espíritus guardianes), componentes somáticos con arma y escudo, y un conjuro en lugar de ataque de oportunidad.",
        "+1 Wisdom (17 → 18). Advantage on concentration saves (protects Spirit Guardians), somatic components with weapon and shield, and a spell instead of an opportunity attack.",
      ),
  },
  {
    id: "asi-12",
    from: 12,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () => L("+2 Sabiduría (18 → 20).", "+2 Wisdom (18 → 20)."),
  },
  {
    id: "asi-16",
    from: 16,
    source: "feat",
    name: L("Mejora de característica", "Ability Score Improvement"),
    desc: () =>
      L(
        "+1 Fuerza (14 → 15) para poder llevar armadura de placas, y +1 Constitución (14 → 15).",
        "+1 Strength (14 → 15) to wear plate armor, and +1 Constitution (14 → 15).",
      ),
  },
  {
    id: "boon-spell-recall",
    from: 19,
    source: "feat",
    name: L("Don del recuerdo de conjuros", "Boon of Spell Recall"),
    desc: () =>
      L(
        "+1 Sabiduría (20 → 21). Al lanzar un conjuro con espacio de nivel 1 a 4, tira 1d4: si coincide con el nivel del espacio, no lo gastas.",
        "+1 Wisdom (20 → 21). When you cast a spell with a level 1–4 slot, roll 1d4: if it matches the slot level, the slot isn't expended.",
      ),
  },
];

const SPELL_PICKS: SpellPick[] = [
  // Cleric cantrips
  { id: "guia", from: 1, group: "cantrip", why: L("+1d4 a la prueba de característica de un aliado.", "+1d4 to an ally's ability check.") },
  { id: "llama-sagrada", from: 1, group: "cantrip", why: L("Daño radiante a distancia; ignora la cobertura.", "Ranged radiant damage; ignores cover.") },
  { id: "palabra-de-resplandor", from: 1, group: "cantrip", why: L("Daña a todos los enemigos que tengas al lado, ideal con Espíritus guardianes.", "Hits every adjacent enemy, ideal with Spirit Guardians.") },
  { id: "tanido-por-los-muertos", from: 4, group: "cantrip", why: L("d12 contra enemigos heridos: tu mejor truco a distancia.", "d12 against hurt enemies: your best ranged cantrip.") },
  { id: "luz", from: 10, group: "cantrip", why: L("Vuelve con el quinto truco del nivel 10.", "Comes back with the fifth cantrip at level 10.") },
  // Species
  { id: "toque-helado", from: 1, group: "species", why: L("Truco del legado ctónico: impide curarse al objetivo.", "Chthonic legacy cantrip: stops the target from healing.") },
  { id: "taumaturgia", from: 1, group: "species", why: L("Voz atronadora, llamas que parpadean: perfecto para sermones.", "Booming voice, flickering flames: perfect for sermons.") },
  { id: "falsa-vida", from: 3, group: "species", why: L("PG temporales gratis una vez al día.", "Free temporary HP once per day.") },
  { id: "rayo-debilitador", from: 5, group: "species", why: L("Un bruto resta 1d8 a su daño y tiene desventaja en Fuerza (1 vez gratis al día).", "A brute subtracts 1d8 from its damage and has disadvantage on Strength (once free per day).") },
  // Prepared (what Morgoth has at level 5, then additions)
  { id: "bendicion", from: 1, group: "prepared", why: L("+1d4 a ataques y salvaciones de 3 aliados. El mejor conjuro de nivel 1 en peleas difíciles.", "+1d4 to attacks and saves for 3 allies. The best level 1 spell in hard fights.") },
  { id: "palabra-de-curacion", from: 1, group: "prepared", why: L("Curación a distancia con acción adicional: levanta a quien caiga.", "Ranged bonus-action healing: picks up whoever drops.") },
  { id: "saeta-guia", from: 1, group: "prepared", why: L("4d6 radiante y ventaja para el siguiente ataque contra el objetivo.", "4d6 radiant and advantage on the next attack against the target.") },
  { id: "santuario", from: 1, group: "prepared", why: L("Protege a un aliado caído o a ti mientras curas.", "Protect a downed ally, or yourself while you heal.") },
  { id: "escudo-de-fe", from: 2, to: 5, group: "prepared", why: L("+2 CA a un aliado (se cambia en nivel 5).", "+2 AC to an ally (swapped out at level 5).") },
  { id: "auxilio", from: 3, group: "prepared", why: L("+5 PG máximos y actuales a 3 aliados durante 8 horas.", "+5 max and current HP to 3 allies for 8 hours.") },
  { id: "restablecimiento-menor", from: 4, group: "prepared", why: L("Quita cegado, ensordecido, envenenado o paralizado.", "Removes Blinded, Deafened, Poisoned or Paralyzed.") },
  { id: "plegaria-de-curacion", from: 5, group: "prepared", why: L("Curación de grupo fuera de combate.", "Out-of-combat group healing.") },
  { id: "palabra-de-curacion-en-masa", from: 5, group: "prepared", why: L("Acción adicional: cura a 6 aliados a la vez.", "Bonus action: heals 6 allies at once.") },
  { id: "espiritus-guardianes", from: 5, group: "prepared", why: L("Tu conjuro estrella: daño cada turno y ralentiza a los enemigos a tu alrededor.", "Your signature spell: damage every turn and slows enemies around you.") },
  { id: "revivir", from: 6, group: "prepared", why: L("Devuelve la vida a un aliado muerto hace menos de 1 minuto (diamante de 300 po).", "Brings back an ally who died less than 1 minute ago (300 GP diamond).") },
  { id: "guardian-de-la-fe", from: 7, group: "prepared", why: L("Un guardián que daña a los enemigos que se acercan, sin concentración.", "A guardian that damages approaching enemies, no concentration.") },
  { id: "destierro", from: 8, group: "prepared", why: L("Saca de la pelea al enemigo más peligroso.", "Remove the most dangerous enemy from the fight.") },
  { id: "curar-heridas-en-masa", from: 9, group: "prepared", why: L("Curación grande para todo el grupo.", "Big healing for the whole party.") },
  { id: "restablecimiento-mayor", from: 9, group: "prepared", why: L("Quita maldiciones, petrificación y cansancio.", "Removes curses, petrification and exhaustion.") },
  { id: "disipar-magia", from: 10, group: "prepared", why: L("Termina conjuros y efectos mágicos.", "Ends spells and magical effects.") },
  { id: "curar", from: 11, group: "prepared", why: L("70 PG y quita cegado, ensordecido y envenenado.", "70 HP and removes Blinded, Deafened and Poisoned.") },
  { id: "tormenta-de-fuego", from: 13, group: "prepared", why: L("Fuego en área enorme, sin dañar a tus aliados.", "Huge area fire that spares your allies.") },
  { id: "aura-sagrada", from: 15, group: "prepared", why: L("Ventaja en salvaciones para todo el grupo y desventaja para quien os ataque.", "Advantage on saves for the whole party and disadvantage for attackers.") },
  { id: "curar-en-masa", from: 17, group: "prepared", why: L("Hasta 700 PG repartidos entre el grupo.", "Up to 700 HP spread across the party.") },
  { id: "resurreccion", from: 18, group: "prepared", why: L("Resucita a alguien muerto hace hasta un siglo.", "Raises someone dead up to a century.") },
  { id: "festin-de-heroes", from: 19, group: "prepared", why: L("Antes de la batalla final: PG extra e inmunidades.", "Before the final battle: extra HP and immunities.") },
  { id: "resurreccion-verdadera", from: 20, group: "prepared", why: L("La resurrección definitiva.", "The ultimate resurrection.") },
  // Light Domain
  { id: "fuego-feerico", from: 3, group: "domain", why: L("Ventaja contra los afectados y anula la invisibilidad.", "Advantage against those affected and cancels invisibility.") },
  { id: "manos-ardientes", from: 3, group: "domain", why: L("Cono de fuego contra grupos cercanos.", "Fire cone against nearby groups.") },
  { id: "rayo-abrasador", from: 3, group: "domain", why: L("Tres rayos de fuego a distancia.", "Three ranged fire rays.") },
  { id: "ver-invisibilidad", from: 3, group: "domain", why: L("Ves invisibles y el Plano Etéreo.", "See invisible things and the Ethereal Plane.") },
  { id: "bola-de-fuego", from: 5, group: "domain", why: L("8d6 de fuego en una esfera de 6 m.", "8d6 fire in a 20-foot sphere.") },
  { id: "luz-del-dia", from: 5, group: "domain", why: L("Luz solar que disipa la oscuridad mágica: letal contra vampiros.", "Sunlight that dispels magical darkness: deadly to vampires.") },
  { id: "muro-de-fuego", from: 7, group: "domain", why: L("Control del campo de batalla con fuego.", "Battlefield control with fire.") },
  { id: "ojo-arcano", from: 7, group: "domain", why: L("Exploración invisible.", "Invisible scouting.") },
  { id: "golpe-flamigero", from: 9, group: "domain", why: L("Columna de fuego y luz divina.", "A column of fire and divine light.") },
  { id: "escudrinar", from: 9, group: "domain", why: L("Espiar a distancia.", "Spy from afar.") },
];

const GEAR: Gear[] = [
  { id: "chain-shirt", from: 1, to: 5, name: L("Camisa de malla", "Chain shirt") },
  { id: "chain-mail", from: 5, to: 16, name: L("Cota de malla (75 po)", "Chain mail (75 GP)") },
  { id: "plate", from: 16, name: L("Armadura de placas (1500 po)", "Plate armor (1,500 GP)") },
  { id: "shield", from: 1, name: L("Escudo con el símbolo de Selûne (símbolo sagrado)", "Shield bearing Selûne's symbol (holy symbol)") },
  { id: "mace", from: 1, to: 5, name: L("Maza y bastón", "Mace and quarterstaff") },
  { id: "warhammer", from: 5, name: L("Martillo de guerra (15 po)", "Warhammer (15 GP)") },
  { id: "healer-kit", from: 5, name: L("Kit de sanador (5 po), necesario para Sanador", "Healer's kit (5 GP), needed for Healer") },
  { id: "diamonds", from: 6, name: L("Diamante de 300 po para Revivir", "300 GP diamond for Revivify") },
  { id: "pack", from: 1, name: L("Paquete de sacerdote, útiles de herborista, lámpara y aceite, linterna sorda, petate, medallón de cuervo", "Priest's pack, herbalism kit, lamp and oil, hooded lantern, bedroll, raven medallion") },
];

function getAttacks(s: Stats): Attack[] {
  const plusWis = s.potent ? ` + ${s.mods.wis}` : "";
  const weaponHit = signed(s.pb + s.mods.str);
  const spellHit = signed(s.spellAttack);
  return [
    {
      name: s.weapon,
      hit: L(weaponHit, weaponHit),
      damage: L(`${s.weaponDie} + ${s.mods.str} contundente`, `${s.weaponDie} + ${s.mods.str} bludgeoning`),
      notes: L("Solo si no puedes lanzar nada mejor", "Only when you have nothing better to cast"),
    },
    {
      name: L("Tañido por los muertos", "Toll the Dead"),
      hit: L(`CD ${s.spellDc} (SAB)`, `DC ${s.spellDc} (WIS)`),
      damage: L(
        `${s.cantripDice}d8${plusWis} necrótico (${s.cantripDice}d12${plusWis} si está herido)`,
        `${s.cantripDice}d8${plusWis} necrotic (${s.cantripDice}d12${plusWis} if hurt)`,
      ),
      notes: L("Alcance 18 m", "Range 60 ft."),
    },
    {
      name: L("Llama sagrada", "Sacred Flame"),
      hit: L(`CD ${s.spellDc} (DES)`, `DC ${s.spellDc} (DEX)`),
      damage: L(`${s.cantripDice}d8${plusWis} radiante`, `${s.cantripDice}d8${plusWis} radiant`),
      notes: L("Alcance 18 m, ignora la cobertura", "Range 60 ft., ignores cover"),
    },
    {
      name: L("Palabra de resplandor", "Word of Radiance"),
      hit: L(`CD ${s.spellDc} (CON)`, `DC ${s.spellDc} (CON)`),
      damage: L(`${s.cantripDice}d6${plusWis} radiante a cada enemigo que elijas a 1,5 m`, `${s.cantripDice}d6${plusWis} radiant to each chosen enemy within 5 ft.`),
      notes: L("Ideal rodeado de enemigos", "Ideal when surrounded"),
    },
    {
      name: L("Toque helado (legado)", "Chill Touch (legacy)"),
      hit: L(spellHit, spellHit),
      damage: L(`${s.cantripDice}d10 necrótico`, `${s.cantripDice}d10 necrotic`),
      notes: L("El objetivo no puede curarse hasta tu siguiente turno", "The target can't regain HP until your next turn"),
    },
    ...(s.level >= 3
      ? [
          {
            name: L("Resplandor del amanecer", "Radiance of the Dawn"),
            hit: L(`CD ${s.spellDc} (CON)`, `DC ${s.spellDc} (CON)`),
            damage: L(`2d10 + ${s.level} radiante, emanación de 9 m`, `2d10 + ${s.level} radiant, 30-ft. emanation`),
            notes: L("Gasta Canalizar divinidad", "Spends Channel Divinity"),
          },
        ]
      : []),
  ];
}

const LEVEL_TIPS: Loc[] = [
  L("Llama sagrada a distancia, Palabra de curación para levantar a quien caiga y Bendición en las peleas duras. Sanador cura sin gastar espacios.", "Sacred Flame at range, Healing Word to pick up whoever drops and Bless in hard fights. Healer heals without spending slots."),
  L("Chispa divina cura o daña sin gastar espacios. Guarda un uso para emergencias.", "Divine Spark heals or harms without slots. Keep a use for emergencies."),
  L("Fulgor protector: usa tu reacción para dar desventaja al ataque que iba a tumbar a un aliado. Resplandor del amanecer contra grupos.", "Warding Flare: spend your reaction to give disadvantage to the attack about to drop an ally. Radiance of the Dawn against groups."),
  L("Tras cada descanso, sermón de Líder inspirador: PG temporales para todo el grupo. Tañido por los muertos hace d12 contra heridos.", "After every rest, give an Inspiring Leader sermon: temporary HP for the whole party. Toll the Dead deals d12 against the hurt."),
  L("Espíritus guardianes y métete entre los enemigos. Compra ya la cota de malla (CA 18) y un kit de sanador.", "Cast Spirit Guardians and walk into the enemies. Buy chain mail (AC 18) and a healer's kit now."),
  L("Fulgor protector se recarga con descanso corto y da PG temporales: úsalo sin miedo. Lleva siempre un diamante para Revivir.", "Warding Flare recharges on a short rest and grants temp HP: use it freely. Always carry a diamond for Revivify."),
  L("Lanzamiento potente suma tu Sabiduría a los trucos. Guardián de la fe protege un pasillo sin concentración.", "Potent Spellcasting adds Wisdom to cantrips. Guardian of Faith holds a corridor without concentration."),
  L("Lanzador en combate te da ventaja para no perder Espíritus guardianes.", "War Caster gives you advantage to keep Spirit Guardians up."),
  L("Espacios de nivel 5: Curar heridas en masa, Restablecimiento mayor y Golpe flamígero.", "Level 5 slots: Mass Cure Wounds, Greater Restoration and Flame Strike."),
  L("Intercesión divina: un conjuro de nivel 5 gratis al día, por ejemplo Alzar a los muertos sin el diamante.", "Divine Intervention: a free level 5 spell per day, for example Raise Dead without the diamond."),
  L("Curar devuelve 70 PG de golpe: tu botón de emergencia.", "Heal restores 70 HP at once: your emergency button."),
  L("Sabiduría 20: CD 17. Tus salvaciones son muy difíciles de superar.", "Wisdom 20: DC 17. Your saves are very hard to beat."),
  L("Tormenta de fuego arrasa grupos enormes sin tocar a tus aliados.", "Fire Storm wipes out huge groups without touching your allies."),
  L("Cada truco que dañe da PG temporales a un aliado: Palabra de resplandor cada turno.", "Every damaging cantrip grants temp HP to an ally: Word of Radiance every turn."),
  L("Aura sagrada antes del jefe: ventaja en salvaciones para todos.", "Holy Aura before the boss: advantage on saves for everyone."),
  L("Armadura de placas: CA 20.", "Plate armor: AC 20."),
  L("Halo de luz y después Bola de fuego o Resplandor del amanecer: los enemigos salvan con desventaja.", "Corona of Light, then Fireball or Radiance of the Dawn: enemies save with disadvantage."),
  L("Cuatro usos de Canalizar divinidad.", "Four uses of Channel Divinity."),
  L("Don del recuerdo de conjuros: a veces lanzas gratis.", "Boon of Spell Recall: sometimes you cast for free."),
  L("Intercesión divina mayor: Selûne concede un Deseo.", "Greater Divine Intervention: Selûne grants a Wish."),
];

export const lightClericBuild = asBuild<Stats>({
  id: "light-cleric",
  guideHref: "/light-cleric",
  title: L("Hoja interactiva: Morgoth", "Interactive sheet: Morgoth"),
  subtitle: L(
    "Tiefling (ctónico) · Clérigo de Selûne (Dominio de la luz) · Ermitaño · Orden divina: Protector",
    "Tiefling (Chthonic) · Cleric of Selûne (Light Domain) · Hermit · Divine Order: Protector",
  ),
  hitDie: 8,
  saveProficiencies: ["wis", "cha"] as Ability[],
  skillProficiencies: ["history", "insight", "medicine", "religion"],
  getStats,
  resources: (s) => [
    {
      label: L("Canalizar divinidad", "Channel Divinity"),
      value: s.channelUses ? String(s.channelUses) : "—",
      sub: s.channelUses ? L("usos", "uses") : undefined,
    },
    {
      label: L("Fulgor protector", "Warding Flare"),
      value: s.flareUses ? String(s.flareUses) : "—",
      sub: s.flareUses ? L("reacciones", "reactions") : undefined,
    },
    {
      label: L("Líder inspirador", "Inspiring Leader"),
      value: s.inspiringTemp ? String(s.inspiringTemp) : "—",
      sub: s.inspiringTemp ? L("PG temp. ×6", "temp HP ×6") : undefined,
    },
  ],
  features: FEATURES,
  featureSources: [
    { key: "class", label: L("Clérigo", "Cleric") },
    { key: "subclass", label: L("Dominio de la luz", "Light Domain") },
    { key: "species", label: L("Especie: Tiefling", "Species: Tiefling") },
    { key: "background", label: L("Trasfondo", "Background") },
    { key: "feat", label: L("Dotes", "Feats") },
  ],
  spellGroups: [
    { key: "cantrip", label: L("Trucos de clérigo", "Cleric cantrips") },
    { key: "prepared", label: L("Conjuros preparados (lista recomendada)", "Prepared spells (recommended list)") },
    { key: "domain", label: L("Conjuros del dominio (siempre preparados)", "Domain spells (always prepared)") },
    { key: "species", label: L("Legado tiefling (1 vez gratis al día)", "Tiefling legacy (once free per day)") },
  ],
  spellPicks: SPELL_PICKS,
  gear: GEAR,
  getAttacks,
  damage: (s) => {
    const toll = s.cantripDice * 6.5 + (s.potent ? s.mods.wis : 0);
    const sg = s.sgDice * 4.5;
    return {
      items: [
        { label: L("Tañido (objetivo herido)", "Toll the Dead (hurt target)"), value: Math.round(toll) },
        { label: L("Espíritus guardianes (por enemigo)", "Spirit Guardians (per enemy)"), value: s.sgDice ? Math.round(sg) : null },
        { label: L("Turno con ambos", "Turn with both"), value: s.sgDice ? Math.round(toll + sg) : null },
      ],
      note: L(
        `Medias. Espíritus guardianes lanzado con espacio de nivel ${s.sgDice || 3} (${s.sgDice || 3}d8), daña a cada enemigo que entre en el aura o termine su turno en ella (1 vez por turno)`,
        `Averages. Spirit Guardians cast with a level ${s.sgDice || 3} slot (${s.sgDice || 3}d8), damaging each enemy that enters the aura or ends its turn there (once per turn)`,
      ),
    };
  },
  tips: LEVEL_TIPS,
});
