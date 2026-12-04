"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import {
  ABILITIES,
  ABILITY_ABBR,
  ABILITY_NAMES,
  FEATURES,
  GEAR,
  INVOCATIONS,
  LEVEL_TIPS,
  SAVE_PROFICIENCIES,
  SKILLS,
  SPELL_PICKS,
  getAttacks,
  getStats,
  isActive,
  signed,
  type FeatureSource,
  type SpellGroup,
} from "@/lib/undead-warlock-build";

export type SheetSpell = {
  name: string;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  description: string;
};

type Props = {
  locale: Locale;
  spells: Record<string, SheetSpell>;
  initialLevel: number;
};

const UI = {
  es: {
    title: "Hoja interactiva: brujo no muerto",
    subtitle: "Renacido · Brujo (Patrón no muerto) · Trasfondo Atormentado · Pacto del filo",
    level: "Nivel",
    prev: "Nivel anterior",
    next: "Nivel siguiente",
    news: "Qué gana en este nivel",
    creation: "Creación del personaje",
    tip: "Consejo para este nivel",
    abilities: "Características",
    save: "Salvación",
    combat: "Combate",
    ac: "CA",
    hp: "PG máximos",
    init: "Iniciativa",
    speed: "Velocidad",
    prof: "Competencia",
    passive: "Percepción pasiva",
    hitDice: "Dados de golpe",
    magic: "Magia del pacto",
    dc: "CD de conjuros",
    spellAtk: "Ataque de conjuro",
    slots: "Espacios",
    slotOf: "de nivel",
    form: "Forma del terror",
    uses: "usos",
    attacks: "Ataques",
    attack: "Ataque",
    hit: "Impacto / CD",
    damage: "Daño",
    avg: "Daño medio por turno",
    avgNormal: "Turno normal",
    avgNova: "Con Castigo arcano",
    avgNote: "Media si aciertan todos los ataques, con Maleficio activo",
    skills: "Habilidades",
    proficient: "competente",
    spells: "Conjuros",
    groups: {
      cantrip: "Trucos",
      prepared: "Conjuros preparados",
      patron: "Conjuros del patrón (siempre preparados)",
      arcanum: "Arcanum místico (1/descanso largo)",
      feature: "Por rasgo de clase",
    } as Record<SpellGroup, string>,
    invocations: "Invocaciones",
    features: "Rasgos y dotes",
    sources: {
      species: "Especie: Renacido",
      background: "Trasfondo",
      class: "Brujo",
      subclass: "Patrón no muerto",
      feat: "Dotes",
    } as Record<FeatureSource, string>,
    gear: "Equipo",
    new: "Nuevo",
    removed: "Sustituido",
    lvl: "nv.",
    cantripShort: "Truco",
    castingTime: "Tiempo",
    range: "Alcance",
    components: "Componentes",
    duration: "Duración",
    open: "Ver en el compendio",
    why: "Por qué",
    profUp: "El bonificador por competencia sube a",
    hpUp: "PG máximos",
    slotsNow: "Espacios de conjuro",
    attacksNow: "Ataques por acción de Atacar",
    newInv: "Invocación nueva",
    lostInv: "Deja de usar",
    newSpell: "Conjuro nuevo",
    lostSpell: "Cambia",
    newFeature: "Rasgo nuevo",
    newGear: "Equipo nuevo",
    abilityUp: "Sube",
    guide: "Leer la guía completa",
    concentration: "Concentración",
  },
  en: {
    title: "Interactive sheet: undead warlock",
    subtitle: "Reborn · Warlock (Undead Patron) · Haunted One background · Pact of the Blade",
    level: "Level",
    prev: "Previous level",
    next: "Next level",
    news: "What you gain at this level",
    creation: "Character creation",
    tip: "Tip for this level",
    abilities: "Abilities",
    save: "Save",
    combat: "Combat",
    ac: "AC",
    hp: "Max HP",
    init: "Initiative",
    speed: "Speed",
    prof: "Proficiency",
    passive: "Passive Perception",
    hitDice: "Hit Dice",
    magic: "Pact Magic",
    dc: "Spell save DC",
    spellAtk: "Spell attack",
    slots: "Slots",
    slotOf: "level",
    form: "Form of Dread",
    uses: "uses",
    attacks: "Attacks",
    attack: "Attack",
    hit: "Hit / DC",
    damage: "Damage",
    avg: "Average damage per turn",
    avgNormal: "Normal turn",
    avgNova: "With Eldritch Smite",
    avgNote: "Average if every attack hits, with Hex active",
    skills: "Skills",
    proficient: "proficient",
    spells: "Spells",
    groups: {
      cantrip: "Cantrips",
      prepared: "Prepared spells",
      patron: "Patron spells (always prepared)",
      arcanum: "Mystic Arcanum (1/long rest)",
      feature: "From a class feature",
    } as Record<SpellGroup, string>,
    invocations: "Invocations",
    features: "Features and feats",
    sources: {
      species: "Species: Reborn",
      background: "Background",
      class: "Warlock",
      subclass: "Undead Patron",
      feat: "Feats",
    } as Record<FeatureSource, string>,
    gear: "Equipment",
    new: "New",
    removed: "Replaced",
    lvl: "lv.",
    cantripShort: "Cantrip",
    castingTime: "Casting time",
    range: "Range",
    components: "Components",
    duration: "Duration",
    open: "Open in the compendium",
    why: "Why",
    profUp: "Proficiency bonus rises to",
    hpUp: "Max HP",
    slotsNow: "Spell slots",
    attacksNow: "Attacks per Attack action",
    newInv: "New invocation",
    lostInv: "Stops using",
    newSpell: "New spell",
    lostSpell: "Swaps out",
    newFeature: "New feature",
    newGear: "New equipment",
    abilityUp: "Increases",
    guide: "Read the full guide",
    concentration: "Concentration",
  },
} as const;

const GROUP_ORDER: SpellGroup[] = ["cantrip", "prepared", "patron", "arcanum", "feature"];
const SOURCE_ORDER: FeatureSource[] = ["class", "subclass", "species", "background", "feat"];

function clampLevel(n: number) {
  return Math.min(20, Math.max(1, Math.round(n) || 1));
}

function NewBadge({ label }: { label: string }) {
  return (
    <span className="ml-2 inline-block rounded-full bg-[var(--accent)] px-2 py-0.5 align-middle text-[0.65rem] font-bold uppercase tracking-wide text-[var(--accent-fg)]">
      {label}
    </span>
  );
}

function Tile({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--stat-bg)] px-3 py-2 text-center">
      <div className="text-[0.7rem] font-semibold uppercase tracking-wide text-[var(--stat-label)]">{label}</div>
      <div className="font-display text-2xl font-bold text-[var(--stat-fg)]">{value}</div>
      {sub ? <div className="text-xs text-[var(--muted)]">{sub}</div> : null}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-4 sm:p-5">
      <h2 className="font-display mb-3 border-b border-[var(--border)] pb-2 text-lg font-bold text-[var(--accent-strong)]">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function UndeadWarlockSheet({ locale, spells, initialLevel }: Props) {
  const t = UI[locale];
  const [level, setLevel] = useState(clampLevel(initialLevel));

  const changeLevel = useCallback((n: number) => setLevel(clampLevel(n)), []);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("level", String(level));
    window.history.replaceState(null, "", url);
  }, [level]);

  const s = useMemo(() => getStats(level), [level]);
  const prev = useMemo(() => (level > 1 ? getStats(level - 1) : null), [level]);
  const attacks = useMemo(() => getAttacks(s), [s]);

  const activeFeatures = FEATURES.filter((f) => isActive(f, level));
  const activeInvocations = INVOCATIONS.filter((i) => isActive(i, level));
  const activeSpells = SPELL_PICKS.filter((p) => isActive(p, level));
  const activeGear = GEAR.filter((g) => isActive(g, level));

  const isNew = (item: { from: number }) => item.from === level;

  const news = useMemo(() => {
    const items: string[] = [];
    if (!prev) return items;
    if (s.pb !== prev.pb) items.push(`${t.profUp} ${signed(s.pb)}`);
    items.push(`${t.hpUp}: ${prev.hp} → ${s.hp} (+${s.hp - prev.hp})`);
    for (const a of ABILITIES) {
      if (s.scores[a] !== prev.scores[a]) {
        items.push(`${t.abilityUp} ${ABILITY_NAMES[a][locale]}: ${prev.scores[a]} → ${s.scores[a]}`);
      }
    }
    if (s.slotCount !== prev.slotCount || s.slotLevel !== prev.slotLevel) {
      items.push(`${t.slotsNow}: ${s.slotCount} ${t.slotOf} ${s.slotLevel}`);
    }
    if (s.attacks !== prev.attacks) items.push(`${t.attacksNow}: ${s.attacks}`);
    for (const f of FEATURES) if (f.from === level) items.push(`${t.newFeature}: ${f.name[locale]}`);
    for (const i of INVOCATIONS) {
      if (i.from === level) items.push(`${t.newInv}: ${i.name[locale]}`);
      if (i.to === level) items.push(`${t.lostInv}: ${i.name[locale]}`);
    }
    for (const p of SPELL_PICKS) {
      const name = spells[p.id]?.name ?? p.id;
      if (p.from === level) items.push(`${t.newSpell} (${t.groups[p.group]}): ${name}`);
      if (p.to === level) items.push(`${t.lostSpell}: ${name}`);
    }
    for (const g of GEAR) if (g.from === level) items.push(`${t.newGear}: ${g.name[locale]}`);
    return items;
  }, [level, prev, s, spells, t, locale]);

  return (
    <div className="space-y-5">
      {/* Header + level picker */}
      <div className="card p-4 sm:p-6">
        <p className="eyebrow">{t.subtitle}</p>
        <h1 className="font-display mt-1 text-3xl font-bold text-[var(--accent-strong)]">{t.title}</h1>
        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => changeLevel(level - 1)}
            disabled={level === 1}
            aria-label={t.prev}
            className="rounded-md border border-[var(--border-strong)] px-3 py-1 text-lg font-bold text-[var(--accent)] disabled:opacity-30"
          >
            ‹
          </button>
          <label className="flex flex-1 items-center gap-3">
            <span className="font-display whitespace-nowrap text-xl font-bold">
              {t.level} {level}
            </span>
            <input
              type="range"
              min={1}
              max={20}
              value={level}
              onChange={(e) => changeLevel(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
              aria-label={t.level}
            />
          </label>
          <button
            type="button"
            onClick={() => changeLevel(level + 1)}
            disabled={level === 20}
            aria-label={t.next}
            className="rounded-md border border-[var(--border-strong)] px-3 py-1 text-lg font-bold text-[var(--accent)] disabled:opacity-30"
          >
            ›
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => changeLevel(n)}
              aria-pressed={n === level}
              className={`h-8 w-8 rounded-md border text-sm font-semibold transition-colors ${
                n === level
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--accent)]"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* What's new */}
      <div className="rounded-xl border-2 border-[var(--gold)] bg-[var(--gold-soft)] p-4 sm:p-5">
        <h2 className="font-display text-lg font-bold text-[var(--accent-strong)]">
          {level === 1 ? t.creation : `${t.news} ${level}`}
        </h2>
        {level === 1 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {activeFeatures.map((f) => (
              <li key={f.id}>{f.name[locale]}</li>
            ))}
            {activeInvocations.map((i) => (
              <li key={i.id}>{i.name[locale]}</li>
            ))}
            {activeSpells.map((p) => (
              <li key={p.id}>{spells[p.id]?.name ?? p.id}</li>
            ))}
          </ul>
        ) : (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {news.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm">
          <strong className="text-[var(--accent-strong)]">{t.tip}:</strong> {LEVEL_TIPS[level - 1][locale]}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        {/* Abilities */}
        <Section title={t.abilities}>
          <div className="grid grid-cols-3 gap-2">
            {ABILITIES.map((a) => {
              const changed = prev && prev.scores[a] !== s.scores[a];
              const save = s.mods[a] + (SAVE_PROFICIENCIES.includes(a) ? s.pb : 0);
              return (
                <div
                  key={a}
                  className={`rounded-lg border px-2 py-2 text-center ${
                    changed ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--stat-bg)]"
                  }`}
                  title={ABILITY_NAMES[a][locale]}
                >
                  <div className="text-xs font-bold text-[var(--stat-label)]">{ABILITY_ABBR[a][locale]}</div>
                  <div className="font-display text-2xl font-bold">{signed(s.mods[a])}</div>
                  <div className="text-sm text-[var(--muted)]">{s.scores[a]}</div>
                  <div className={`mt-1 text-[0.7rem] ${SAVE_PROFICIENCIES.includes(a) ? "font-bold text-[var(--accent)]" : "text-[var(--muted)]"}`}>
                    {t.save} {signed(save)}
                  </div>
                </div>
              );
            })}
          </div>
          <h3 className="font-display mt-5 mb-2 font-bold text-[var(--accent-strong)]">{t.skills}</h3>
          <ul className="grid grid-cols-1 gap-x-4 text-sm sm:grid-cols-2">
            {SKILLS.map((sk) => {
              const bonus = s.mods[sk.ability] + (sk.proficient ? s.pb : 0);
              return (
                <li key={sk.key} className="flex justify-between border-b border-dotted border-[var(--border)] py-0.5">
                  <span className={sk.proficient ? "font-semibold" : ""}>
                    {sk.proficient ? "● " : "○ "}
                    {sk.name[locale]}{" "}
                    <span className="text-xs text-[var(--muted)]">({ABILITY_ABBR[sk.ability][locale]})</span>
                  </span>
                  <span className={sk.proficient ? "font-bold text-[var(--accent)]" : ""}>{signed(bonus)}</span>
                </li>
              );
            })}
          </ul>
        </Section>

        <div className="space-y-5">
          {/* Combat */}
          <Section title={t.combat}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Tile label={t.ac} value={s.ac} />
              <Tile label={t.hp} value={s.hp} />
              <Tile label={t.init} value={signed(s.initiative)} />
              <Tile label={t.speed} value={s.speed[locale]} />
              <Tile label={t.prof} value={signed(s.pb)} />
              <Tile label={t.passive} value={s.passivePerception} />
              <Tile label={t.hitDice} value={`${level}d8`} />
              <Tile
                label={t.form}
                value={s.formUses ? `${s.formUses}` : "—"}
                sub={s.formUses ? `${t.uses} · 1d10+${level}` : undefined}
              />
            </div>
            <p className="mt-2 text-xs text-[var(--muted)]">
              {t.ac}: {s.acNote[locale]}
            </p>
          </Section>

          {/* Magic */}
          <Section title={t.magic}>
            <div className="grid grid-cols-3 gap-2">
              <Tile label={t.dc} value={s.spellDc} />
              <Tile label={t.spellAtk} value={signed(s.spellAttack)} />
              <Tile label={t.slots} value={`${s.slotCount}`} sub={`${t.slotOf} ${s.slotLevel}`} />
            </div>
            <div className="mt-3 flex items-center gap-1.5" aria-hidden>
              {Array.from({ length: s.slotCount }, (_, i) => (
                <span key={i} className="h-4 w-4 rotate-45 border-2 border-[var(--accent)] bg-[var(--accent-soft)]" />
              ))}
            </div>
          </Section>
        </div>
      </div>

      {/* Attacks */}
      <Section title={t.attacks}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-[var(--accent)] text-left text-[var(--accent-strong)]">
                <th className="py-1.5 pr-3">{t.attack}</th>
                <th className="py-1.5 pr-3">{t.hit}</th>
                <th className="py-1.5 pr-3">{t.damage}</th>
              </tr>
            </thead>
            <tbody>
              {attacks.map((a) => (
                <tr key={a.name.en} className="border-b border-[var(--border)] align-top">
                  <td className="py-2 pr-3 font-semibold">
                    {a.name[locale]}
                    {a.notes[locale] ? (
                      <div className="text-xs font-normal text-[var(--muted)]">{a.notes[locale]}</div>
                    ) : null}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap">{a.hit[locale]}</td>
                  <td className="py-2 pr-3">{a.damage[locale]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:max-w-md">
          <Tile label={t.avgNormal} value={`≈ ${s.avgTurn}`} />
          <Tile label={t.avgNova} value={s.smiteDice ? `≈ ${s.avgNova}` : "—"} />
        </div>
        <p className="mt-2 text-xs text-[var(--muted)]">{t.avgNote}.</p>
      </Section>

      {/* Spells */}
      <Section title={t.spells}>
        <div className="space-y-5">
          {GROUP_ORDER.map((group) => {
            const picks = activeSpells.filter((p) => p.group === group);
            if (!picks.length) return null;
            return (
              <div key={group}>
                <h3 className="font-display mb-2 font-bold text-[var(--accent-strong)]">
                  {t.groups[group]} <span className="text-sm text-[var(--muted)]">({picks.length})</span>
                </h3>
                <div className="space-y-1.5">
                  {picks.map((p) => {
                    const sp = spells[p.id];
                    return (
                      <details
                        key={p.id}
                        className={`group rounded-lg border ${
                          isNew(p) ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--surface)]"
                        }`}
                      >
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2">
                          <span>
                            <span className="font-semibold">{sp?.name ?? p.id}</span>
                            <span className="ml-2 text-xs text-[var(--muted)]">
                              {sp ? (sp.level === 0 ? t.cantripShort : `${t.lvl} ${sp.level}`) : ""}
                              {sp?.castingTime ? ` · ${sp.castingTime}` : ""}
                              {sp?.duration.toLowerCase().includes("concentra") ? ` · ${t.concentration}` : ""}
                            </span>
                            {isNew(p) ? <NewBadge label={t.new} /> : null}
                          </span>
                          <span className="text-[var(--accent)] transition-transform group-open:rotate-90">›</span>
                        </summary>
                        <div className="space-y-2 border-t border-[var(--border)] px-3 py-3 text-sm">
                          <p>
                            <strong className="text-[var(--accent-strong)]">{t.why}:</strong> {p.why[locale]}
                          </p>
                          {sp ? (
                            <>
                              <dl className="grid grid-cols-1 gap-x-4 gap-y-0.5 text-xs sm:grid-cols-2">
                                <div>
                                  <dt className="inline font-semibold">{t.castingTime}: </dt>
                                  <dd className="inline">{sp.castingTime}</dd>
                                </div>
                                <div>
                                  <dt className="inline font-semibold">{t.range}: </dt>
                                  <dd className="inline">{sp.range}</dd>
                                </div>
                                <div>
                                  <dt className="inline font-semibold">{t.components}: </dt>
                                  <dd className="inline">{sp.components}</dd>
                                </div>
                                <div>
                                  <dt className="inline font-semibold">{t.duration}: </dt>
                                  <dd className="inline">{sp.duration}</dd>
                                </div>
                              </dl>
                              <p className="whitespace-pre-line font-serif leading-relaxed">
                                {sp.description}
                              </p>
                            </>
                          ) : null}
                          <Link href={`/spells/${p.id}`} className="inline-block text-xs font-semibold text-[var(--accent)] underline">
                            {t.open} →
                          </Link>
                        </div>
                      </details>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      {/* Invocations */}
      <Section title={`${t.invocations} (${activeInvocations.length})`}>
        <ul className="space-y-2">
          {activeInvocations.map((i) => (
            <li
              key={i.id}
              className={`rounded-lg border px-3 py-2 text-sm ${
                isNew(i) ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)]"
              }`}
            >
              <span className="font-semibold">{i.name[locale]}</span>
              {isNew(i) ? <NewBadge label={t.new} /> : null}
              <p className="mt-0.5 text-[var(--muted)]">{i.desc(s)[locale]}</p>
            </li>
          ))}
        </ul>
        {INVOCATIONS.filter((i) => i.to === level).map((i) => (
          <p key={i.id} className="mt-2 text-xs text-[var(--muted)] line-through">
            {i.name[locale]} ({t.removed})
          </p>
        ))}
      </Section>

      {/* Features */}
      <Section title={t.features}>
        <div className="space-y-4">
          {SOURCE_ORDER.map((src) => {
            const feats = activeFeatures.filter((f) => f.source === src);
            if (!feats.length) return null;
            return (
              <div key={src}>
                <h3 className="font-display mb-2 font-bold text-[var(--accent-strong)]">{t.sources[src]}</h3>
                <ul className="space-y-2">
                  {feats.map((f) => (
                    <li
                      key={f.id}
                      className={`rounded-lg border px-3 py-2 text-sm ${
                        isNew(f) ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)]"
                      }`}
                    >
                      <span className="font-semibold">{f.name[locale]}</span>
                      <span className="ml-2 text-xs text-[var(--muted)]">
                        {t.lvl} {f.from}
                      </span>
                      {isNew(f) ? <NewBadge label={t.new} /> : null}
                      <p className="mt-0.5 text-[var(--muted)]">{f.desc(s)[locale]}</p>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Section>

      {/* Gear */}
      <Section title={t.gear}>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {activeGear.map((g) => (
            <li key={g.id}>
              {g.name[locale]}
              {isNew(g) ? <NewBadge label={t.new} /> : null}
            </li>
          ))}
        </ul>
      </Section>

      <p className="text-center">
        <Link href="/undead-warlock" className="font-semibold text-[var(--accent)] underline">
          {t.guide} →
        </Link>
      </p>
    </div>
  );
}
