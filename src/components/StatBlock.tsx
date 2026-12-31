import type { Locale } from "@/i18n/routing";
import type { Monster } from "@/lib/types";
import { t } from "@/lib/localized";
import { useTranslations } from "next-intl";

function mod(score: number): string {
  const m = Math.floor((score - 10) / 2);
  return m >= 0 ? `+${m}` : `${m}`;
}

type Props = {
  monster: Monster;
  locale: Locale;
};

/** Used by server pages and inside the online table. */
export function StatBlock({ monster, locale }: Props) {
  const m = useTranslations("monsters");
  const scores = [
    [m("str"), monster.abilityScores.str],
    [m("dex"), monster.abilityScores.dex],
    [m("con"), monster.abilityScores.con],
    [m("int"), monster.abilityScores.int],
    [m("wis"), monster.abilityScores.wis],
    [m("cha"), monster.abilityScores.cha],
  ] as const;

  const sections: {
    key: string;
    title: string;
    items: Monster["traits"];
  }[] = [
    { key: "traits", title: m("traits"), items: monster.traits },
    { key: "actions", title: m("actions"), items: monster.actions },
    {
      key: "bonus",
      title: m("bonusActions"),
      items: monster.bonusActions,
    },
    { key: "reactions", title: m("reactions"), items: monster.reactions },
    {
      key: "legendary",
      title: m("legendaryActions"),
      items: monster.legendaryActions,
    },
  ];

  return (
    <article className="stat-block overflow-hidden rounded-xl border border-[var(--stat-border)] border-t-4 border-b-4 border-t-[var(--gold)] border-b-[var(--gold)] bg-[var(--stat-bg)] text-[var(--stat-fg)] shadow-[var(--shadow-lift)]">
      <header className="px-5 pt-5 pb-3">
        <h1 className="font-display text-3xl font-bold text-[var(--stat-name)]">
          {t(monster.name, locale)}
        </h1>
        <p className="font-serif text-lg italic text-[var(--stat-muted)]">
          {t(monster.size, locale)} {t(monster.type, locale)},{" "}
          {t(monster.alignment, locale)}
        </p>
      </header>
      <div className="rule-taper mx-5" />

      <div className="space-y-1 px-5 py-3 text-[0.95rem]">
        <p>
          <strong className="text-[var(--stat-label)]">{m("armorClass")}</strong>{" "}
          {monster.armorClass}
          {monster.armorNote ? ` (${t(monster.armorNote, locale)})` : null}
          {monster.initiative ? (
            <>
              <span className="mx-2 text-[var(--stat-muted)]">·</span>
              <strong className="text-[var(--stat-label)]">{m("initiative")}</strong>{" "}
              {monster.initiative}
            </>
          ) : null}
        </p>
        <p>
          <strong className="text-[var(--stat-label)]">{m("hitPoints")}</strong>{" "}
          {monster.hitPoints}
        </p>
        <p>
          <strong className="text-[var(--stat-label)]">{m("speed")}</strong>{" "}
          {t(monster.speed, locale)}
        </p>
      </div>
      <div className="rule-taper mx-5" />

      <div className="mx-5 grid grid-cols-3 gap-2 py-3 sm:grid-cols-6">
        {scores.map(([label, score]) => (
          <div key={label} className="rounded-md border border-[var(--stat-border)] bg-white/50 py-1.5 text-center">
            <div className="text-xs font-bold text-[var(--stat-label)]">
              {label}
            </div>
            <div className="font-semibold">
              {score} ({mod(score)})
            </div>
          </div>
        ))}
      </div>
      <div className="rule-taper mx-5" />

      <div className="space-y-1 px-5 py-3 text-[0.95rem]">
        {(
          [
            ["savingThrows", monster.savingThrows],
            ["skills", monster.skills],
            ["vulnerabilities", monster.vulnerabilities],
            ["resistances", monster.resistances],
            ["immunities", monster.immunities],
            ["gear", monster.gear],
          ] as const
        ).map(([key, value]) =>
          value ? (
            <p key={key}>
              <strong className="text-[var(--stat-label)]">{m(key)}</strong>{" "}
              {t(value, locale)}
            </p>
          ) : null,
        )}
        <p>
          <strong className="text-[var(--stat-label)]">{m("senses")}</strong>{" "}
          {t(monster.senses, locale)}
        </p>
        <p>
          <strong className="text-[var(--stat-label)]">{m("languages")}</strong>{" "}
          {t(monster.languages, locale)}
        </p>
        <p>
          <strong className="text-[var(--stat-label)]">{m("cr")}</strong>{" "}
          {monster.challengeRating}
          {monster.proficiencyBonus
            ? ` (${m("pb")} ${monster.proficiencyBonus})`
            : ""}
        </p>
      </div>

      <div className="rule-taper mx-5" />
      <div className="space-y-4 px-5 py-4">
        {sections.map((section) =>
          section.items.length > 0 ? (
            <section key={section.key}>
              <h2 className="mb-2 border-b border-[var(--stat-rule)] pb-0.5 font-display text-lg font-bold text-[var(--stat-name)]">
                {section.title}
              </h2>
              <ul className="space-y-2.5 font-serif text-[1.02rem] leading-relaxed">
                {section.items.map((item, i) => (
                  <li key={`${section.key}-${i}`} className="whitespace-pre-line">
                    <strong className="italic text-[var(--stat-name)]">{t(item.name, locale)}.</strong>{" "}
                    {t(item.description, locale)}
                  </li>
                ))}
              </ul>
            </section>
          ) : null,
        )}
      </div>
    </article>
  );
}
