"use client";

import { useEffect, useState } from "react";
import type { GuideSectionKey } from "@/lib/guides";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Language } from "@/lib/languages";
import { Checkbox } from "@/components/checkbox";
import { FlagStripe } from "@/components/shared-layout";

type TicketSectionKey = GuideSectionKey | "source";

const guideSlug = "apply-national-id";
const storageKey = `know-uganda:checklist:${guideSlug}`;
const rowCopy: { key: TicketSectionKey; labelKey: TranslationKey }[] = [
  { key: "bring", labelKey: "six.bring" },
  { key: "fees", labelKey: "six.fees" },
  { key: "where", labelKey: "six.where" },
  { key: "time", labelKey: "six.time" },
  { key: "rejection", labelKey: "six.rejection" },
  { key: "source", labelKey: "six.source" },
];

export function TicketBar({ label, tag }: { label: string; tag: string }) {
  return (
    <div className="ticket-bar">
      <span>{label}</span>
      <span>{tag}</span>
    </div>
  );
}

export function TicketRow({
  lang,
  label,
  checked,
  onChange,
  rowKey,
  statusBelow = false,
}: {
  lang: Language;
  label: string;
  checked: boolean;
  onChange: () => void;
  rowKey: TicketSectionKey;
  statusBelow?: boolean;
}) {
  return (
    <label
      className={`ticket-row ticket-row--${rowKey}${statusBelow ? " ticket-row--status-below" : ""}`}
    >
      <Checkbox variant="ticket" checked={checked} onChange={onChange} />
      <span className="ticket-row-label">{label}</span>
      <span className="ticket-row-status">{t(lang, "status.confirm")}</span>
    </label>
  );
}

export function Ticket({ lang }: { lang: Language }) {
  const [checked, setChecked] = useState([true, true, false, false, false, false]);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const rows: { key: TicketSectionKey; label: string }[] = [
    ...rowCopy.map(({ key, labelKey }) => ({
      key,
      label: t(lang, labelKey),
    })),
  ];

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(storageKey);

        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (
            Array.isArray(parsed) &&
            parsed.length === rowCopy.length &&
            parsed.every((value) => typeof value === "boolean")
          ) {
            setChecked(parsed);
          }
        }
      } catch {
        // Storage can be unavailable in private or restricted browsing modes.
      }

      setStorageLoaded(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!storageLoaded) {
      return;
    }

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(checked));
    } catch {
      // Storage can be unavailable in private or restricted browsing modes.
    }
  }, [checked, storageLoaded]);

  return (
    <fieldset className="ticket">
      <legend className="visually-hidden">{t(lang, "ticket.legend")}</legend>
      <FlagStripe className="ticket-stripe" />
      <TicketBar label={t(lang, "ticket.bar")} tag={t(lang, "ticket.tag")} />
      <h2 className="ticket-title">{t(lang, "ticket.title")}</h2>
      <div className="ticket-rows">
        {rows.map(({ key, label }, index) => (
          <TicketRow
            checked={checked[index]}
            key={key}
            lang={lang}
            label={label}
            rowKey={key}
            statusBelow={key === "time" || key === "rejection" || key === "source"}
            onChange={() =>
              setChecked((current) =>
                current.map((value, row) => (row === index ? !value : value)),
              )
            }
          />
        ))}
      </div>
      <p className="ticket-footer">{t(lang, "ticket.footer")}</p>
    </fieldset>
  );
}
