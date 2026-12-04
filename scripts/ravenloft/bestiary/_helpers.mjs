// Shared helpers for the Ravenloft bestiary (chapter 5) data files.
// Short fields are written "español|English"; long text is Spanish only
// (the site falls back to Spanish when the English text is empty).

export const L = (es, en = "") => ({ es, en });
const pair = (v) => {
  if (v == null) return undefined;
  const [es, en = ""] = v.split("|");
  return L(es.trim(), en.trim());
};
const entries = (list = []) => list.map(([name, description]) => ({ name: pair(name), description: L(description) }));

/**
 * @param {object} m
 *   slug, name "es|en", size "es|en", type "es|en", al "es|en", ac, init, hp, speed "es|en",
 *   ab [str,dex,con,int,wis,cha], saves, skills, vul, res, imm, gear, senses, lang (all "es|en"),
 *   cr, pb, traits/actions/bonus/reactions/legendary [["Nombre|Name", "texto"]], desc (Spanish lore)
 */
export function M(m) {
  const [str, dex, con, int, wis, cha] = m.ab;
  const out = {
    id: `monster-${m.slug}`,
    slug: m.slug,
    name: pair(m.name),
    size: pair(m.size),
    type: pair(m.type),
    alignment: pair(m.al),
    armorClass: m.ac,
    hitPoints: m.hp,
    initiative: m.init,
    speed: pair(m.speed),
    abilityScores: { str, dex, con, int, wis, cha },
    savingThrows: pair(m.saves),
    skills: pair(m.skills),
    vulnerabilities: pair(m.vul),
    resistances: pair(m.res),
    immunities: pair(m.imm),
    gear: pair(m.gear),
    senses: pair(m.senses),
    languages: pair(m.lang ?? "Ninguno|None"),
    challengeRating: String(m.cr),
    proficiencyBonus: m.pb,
    traits: entries(m.traits),
    actions: entries(m.actions),
    bonusActions: entries(m.bonus),
    reactions: entries(m.reactions),
    legendaryActions: entries(m.legendary),
    description: m.desc ? L(m.desc) : undefined,
    source: "ravenloft",
  };
  for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out;
}
