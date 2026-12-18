"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { ABILITIES, ABILITY_ABBR, ABILITY_NAMES, SKILLS, isActive, signed } from "@/lib/builds/common";
import { getBuild } from "@/lib/builds";
import type { SheetSpell } from "@/lib/builds/spells";

type Props = {
  buildId: string;
  locale: Locale;
  spells: Record<string, SheetSpell>;
  initialLevel: number;
};

const UI = {
  es: {
    level: "Nivel",
    prev: "Nivel anterior",
    next: "Nivel siguiente",
    news: "Qué gana en el nivel",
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
    magic: "Magia",
    dc: "CD de conjuros",
    spellAtk: "Ataque de conjuro",
    slots: "Espacios de conjuro",
    slotLevel: "Nv.",
    attacks: "Ataques y trucos de daño",
    attack: "Ataque",
    hit: "Impacto / CD",
    damage: "Daño",
    skills: "Habilidades",
    spells: "Conjuros",
    features: "Rasgos y dotes",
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
    notInCompendium: "Este conjuro aún no está en el compendio.",
    profUp: "El bonificador por competencia sube a",
    hpUp: "PG máximos",
    slotsNow: "Espacios de conjuro",
    newOption: "Nueva",
    lostOption: "Deja de usar",
    newSpell: "Conjuro nuevo",
    lostSpell: "Cambia",
    newFeature: "Rasgo nuevo",
    newGear: "Equipo nuevo",
    abilityUp: "Sube",
    acUp: "CA",
    guide: "Leer la guía completa",
    concentration: "Concentración",
  },
  en: {
    level: "Level",
    prev: "Previous level",
    next: "Next level",
    news: "What you gain at level",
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
    magic: "Magic",
    dc: "Spell save DC",
    spellAtk: "Spell attack",
    slots: "Spell slots",
    slotLevel: "Lv.",
    attacks: "Attacks and damaging cantrips",
    attack: "Attack",
    hit: "Hit / DC",
    damage: "Damage",
    skills: "Skills",
    spells: "Spells",
    features: "Features and feats",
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
    notInCompendium: "This spell isn't in the compendium yet.",
    profUp: "Proficiency bonus rises to",
    hpUp: "Max HP",
    slotsNow: "Spell slots",
    newOption: "New",
    lostOption: "Stops using",
    newSpell: "New spell",
    lostSpell: "Swaps out",
    newFeature: "New feature",
    newGear: "New equipment",
    abilityUp: "Increases",
    acUp: "AC",
    guide: "Read the full guide",
    concentration: "Concentration",
  },
} as const;

const clampLevel = (n: number) => Math.min(20, Math.max(1, Math.round(n) || 1));
const slotsText = (slots: { level: number; count: number }[]) => slots.map((s) => s.count).join("/");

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

export function CharacterBuildSheet({ buildId, locale, spells, initialLevel }: Props) {
  const build = getBuild(buildId);
  const t = UI[locale];
  const [level, setLevel] = useState(clampLevel(initialLevel));
  const changeLevel = useCallback((n: number) => setLevel(clampLevel(n)), []);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("level", String(level));
    window.history.replaceState(null, "", url);
  }, [level]);

  const s = useMemo(() => build.getStats(level), [build, level]);
  const prev = useMemo(() => (level > 1 ? build.getStats(level - 1) : null), [build, level]);

  const spellName = useCallback(
    (id: string) => spells[id]?.name ?? build.spellPicks.find((p) => p.id === id)?.name?.[locale] ?? id,
    [spells, build, locale],
  );

  const activeFeatures = build.features.filter((f) => isActive(f, level));
  const activeOptions = build.options?.items.filter((i) => isActive(i, level)) ?? [];
  const activeSpells = build.spellPicks.filter((p) => isActive(p, level));
  const activeGear = build.gear.filter((g) => isActive(g, level));
  const attacks = build.getAttacks(s);
  const damage = build.damage(s);
  const isNew = (item: { from: number }) => item.from === level;
  const hasMagic = s.slots.length > 0 || build.spellPicks.length > 0;

  const news = useMemo(() => {
    const items: string[] = [];
    if (!prev) return items;
    if (s.pb !== prev.pb) items.push(`${t.profUp} ${signed(s.pb)}`);
    items.push(`${t.hpUp}: ${prev.hp} → ${s.hp} (+${s.hp - prev.hp})`);
    if (s.ac !== prev.ac) items.push(`${t.acUp}: ${prev.ac} → ${s.ac}`);
    for (const a of ABILITIES) {
      if (s.scores[a] !== prev.scores[a]) {
        items.push(`${t.abilityUp} ${ABILITY_NAMES[a][locale]}: ${prev.scores[a]} → ${s.scores[a]}`);
      }
    }
    if (slotsText(s.slots) !== slotsText(prev.slots)) {
      items.push(`${t.slotsNow}: ${s.slots.map((x) => `${x.count}× ${t.slotLevel} ${x.level}`).join(", ")}`);
    }
    for (const f of build.features) if (f.from === level) items.push(`${t.newFeature}: ${f.name[locale]}`);
    for (const o of build.options?.items ?? []) {
      if (o.from === level) items.push(`${t.newOption} (${build.options!.title[locale]}): ${o.name[locale]}`);
      if (o.to === level) items.push(`${t.lostOption}: ${o.name[locale]}`);
    }
    for (const p of build.spellPicks) {
      const group = build.spellGroups.find((g) => g.key === p.group)?.label[locale] ?? "";
      if (p.from === level) items.push(`${t.newSpell} (${group}): ${spellName(p.id)}`);
      if (p.to === level) items.push(`${t.lostSpell}: ${spellName(p.id)}`);
    }
    for (const g of build.gear) if (g.from === level) items.push(`${t.newGear}: ${g.name[locale]}`);
    return items;
  }, [build, level, prev, s, t, locale, spellName]);

  return (
    <div className="space-y-5">
      {/* Header + level picker */}
      <div className="card p-4 sm:p-6">
        <p className="eyebrow">{build.subtitle[locale]}</p>
        <h1 className="font-display mt-1 text-3xl font-bold text-[var(--accent-strong)]">{build.title[locale]}</h1>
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
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {level === 1
            ? [
                ...activeFeatures.map((f) => f.name[locale]),
                ...activeOptions.map((o) => o.name[locale]),
                ...activeSpells.map((p) => spellName(p.id)),
              ].map((n, i) => <li key={i}>{n}</li>)
            : news.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
        <p className="mt-3 text-sm">
          <strong className="text-[var(--accent-strong)]">{t.tip}:</strong> {build.tips[level - 1]?.[locale]}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        {/* Abilities + skills */}
        <Section title={t.abilities}>
          <div className="grid grid-cols-3 gap-2">
            {ABILITIES.map((a) => {
              const changed = prev && prev.scores[a] !== s.scores[a];
              const proficient =
                build.saveProficiencies.includes(a) ||
                (build.allSavesFrom !== undefined && level >= build.allSavesFrom);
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
                  <div className={`mt-1 text-[0.7rem] ${proficient ? "font-bold text-[var(--accent)]" : "text-[var(--muted)]"}`}>
                    {t.save} {signed(s.mods[a] + (proficient ? s.pb : 0))}
                  </div>
                </div>
              );
            })}
          </div>
          <h3 className="font-display mt-5 mb-2 font-bold text-[var(--accent-strong)]">{t.skills}</h3>
          <ul className="grid grid-cols-1 gap-x-4 text-sm sm:grid-cols-2">
            {SKILLS.map((sk) => {
              const proficient = build.skillProficiencies.includes(sk.key);
              const expert = build.skillExpertise?.some((e) => e.key === sk.key && e.from <= level) ?? false;
              const half =
                build.halfProficiencyFrom !== undefined && level >= build.halfProficiencyFrom
                  ? Math.floor(s.pb / 2)
                  : 0;
              return (
                <li key={sk.key} className="flex justify-between border-b border-dotted border-[var(--border)] py-0.5">
                  <span className={proficient ? "font-semibold" : ""}>
                    {expert ? "◆ " : proficient ? "● " : "○ "}
                    {sk.name[locale]} <span className="text-xs text-[var(--muted)]">({ABILITY_ABBR[sk.ability][locale]})</span>
                  </span>
                  <span className={proficient ? "font-bold text-[var(--accent)]" : ""}>
                    {signed(s.mods[sk.ability] + (expert ? 2 * s.pb : proficient ? s.pb : half))}
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>

        <div className="space-y-5">
          <Section title={t.combat}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Tile label={t.ac} value={s.ac} />
              <Tile label={t.hp} value={s.hp} />
              <Tile label={t.init} value={signed(s.initiative)} />
              <Tile label={t.speed} value={s.speed[locale]} />
              <Tile label={t.prof} value={signed(s.pb)} />
              <Tile label={t.passive} value={s.passivePerception} />
              <Tile label={t.hitDice} value={`${level}d${build.hitDie}`} />
              {build.resources(s).map((r) => (
                <Tile key={r.label.en} label={r.label[locale]} value={r.value} sub={r.sub?.[locale]} />
              ))}
            </div>
            <p className="mt-2 text-xs text-[var(--muted)]">
              {t.ac}: {s.acNote[locale]}
            </p>
          </Section>

          {hasMagic ? (
            <Section title={t.magic}>
            <div className="grid grid-cols-2 gap-2">
              <Tile label={t.dc} value={s.spellDc} />
              <Tile label={t.spellAtk} value={signed(s.spellAttack)} />
            </div>
            <h3 className="mt-4 mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--stat-label)]">{t.slots}</h3>
            <div className="flex flex-wrap gap-3">
              {s.slots.map((slot) => {
                const before = prev?.slots.find((x) => x.level === slot.level)?.count ?? 0;
                return (
                  <div
                    key={slot.level}
                    className={`rounded-md border px-2 py-1 text-center ${
                      before !== slot.count ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)]"
                    }`}
                  >
                    <div className="text-[0.7rem] font-bold text-[var(--stat-label)]">
                      {t.slotLevel} {slot.level}
                    </div>
                    <div className="mt-1 flex gap-1" aria-label={`${slot.count}`}>
                      {Array.from({ length: slot.count }, (_, i) => (
                        <span key={i} className="h-3 w-3 rotate-45 border-2 border-[var(--accent)] bg-[var(--surface)]" />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            </Section>
          ) : null}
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
                    {a.notes[locale] ? <div className="text-xs font-normal text-[var(--muted)]">{a.notes[locale]}</div> : null}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap">{a.hit[locale]}</td>
                  <td className="py-2 pr-3">{a.damage[locale]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {damage.items.map((d) => (
            <Tile key={d.label.en} label={d.label[locale]} value={d.value === null ? "—" : `≈ ${d.value}`} />
          ))}
        </div>
        <p className="mt-2 text-xs text-[var(--muted)]">{damage.note[locale]}.</p>
      </Section>

      {/* Spells */}
      {build.spellPicks.length ? (
      <Section title={t.spells}>
        <div className="space-y-5">
          {build.spellGroups.map((group) => {
            const picks = activeSpells.filter((p) => p.group === group.key);
            if (!picks.length) return null;
            return (
              <div key={group.key}>
                <h3 className="font-display mb-2 font-bold text-[var(--accent-strong)]">
                  {group.label[locale]} <span className="text-sm text-[var(--muted)]">({picks.length})</span>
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
                            <span className="font-semibold">{spellName(p.id)}</span>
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
                              <p className="whitespace-pre-line font-serif leading-relaxed">{sp.description}</p>
                              <Link href={`/spells/${p.id}`} className="inline-block text-xs font-semibold text-[var(--accent)] underline">
                                {t.open} →
                              </Link>
                            </>
                          ) : (
                            <p className="text-xs text-[var(--muted)]">{t.notInCompendium}</p>
                          )}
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
      ) : null}

      {/* Class options (e.g. invocations) */}
      {build.options ? (
        <Section title={`${build.options.title[locale]} (${activeOptions.length})`}>
          <ul className="space-y-2">
            {activeOptions.map((o) => (
              <li
                key={o.id}
                className={`rounded-lg border px-3 py-2 text-sm ${
                  isNew(o) ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)]"
                }`}
              >
                <span className="font-semibold">{o.name[locale]}</span>
                {isNew(o) ? <NewBadge label={t.new} /> : null}
                <p className="mt-0.5 text-[var(--muted)]">{o.desc(s)[locale]}</p>
              </li>
            ))}
          </ul>
          {build.options.items
            .filter((o) => o.to === level)
            .map((o) => (
              <p key={o.id} className="mt-2 text-xs text-[var(--muted)] line-through">
                {o.name[locale]} ({t.removed})
              </p>
            ))}
        </Section>
      ) : null}

      {/* Features */}
      <Section title={t.features}>
        <div className="space-y-4">
          {build.featureSources.map((src) => {
            const feats = activeFeatures.filter((f) => f.source === src.key);
            if (!feats.length) return null;
            return (
              <div key={src.key}>
                <h3 className="font-display mb-2 font-bold text-[var(--accent-strong)]">{src.label[locale]}</h3>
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
        <Link href={build.guideHref} className="font-semibold text-[var(--accent)] underline">
          {t.guide} →
        </Link>
      </p>
    </div>
  );
}
