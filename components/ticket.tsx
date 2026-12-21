"use client";

import { useEffect, useState } from "react";
import type { GuideSectionKey } from "@/lib/guides";
import { Checkbox } from "@/components/checkbox";
import { FlagStripe } from "@/components/shared-layout";
import type { TicketData } from "@/lib/ticket-data";
import { localizedHref, type Language } from "@/lib/languages";

type TicketSectionKey = GuideSectionKey | "source";

const rowKeys: TicketSectionKey[] = [
  "bring",
  "fees",
  "where",
  "time",
  "rejection",
  "source",
];

export type TicketCopy = {
  legend: string;
  bar: string;
  title: string;
  footer: string;
  statusConfirm: string;
  seeGuide: string;
  rowLabels: Record<TicketSectionKey, string>;
};

export function TicketBar({ label, tag }: { label: string; tag: string }) {
  return (
    <div className="ticket-bar">
      <span>{label}</span>
      <span>{tag}</span>
    </div>
  );
}

export function TicketRow({
  label,
  statusLabel,
  checked,
  onChange,
  rowKey,
  statusBelow = false,
  href,
  seeGuide,
}: {
  label: string;
  statusLabel: string;
  checked: boolean;
  onChange: () => void;
  rowKey: TicketSectionKey;
  statusBelow?: boolean;
  href?: string;
  seeGuide?: string;
}) {
  return (
    <div
      className={`ticket-row ticket-row--${rowKey}${statusBelow ? " ticket-row--status-below" : ""}`}
    >
      <label className="ticket-row-check">
        <Checkbox variant="ticket" checked={checked} onChange={onChange} />
        <span className="ticket-row-label">{label}</span>
      </label>
      {href ? (
        <a
          aria-label={`${seeGuide ?? statusLabel}: ${label}`}
          className="ticket-row-status ticket-row-link"
          href={href}
        >
          {statusLabel}
        </a>
      ) : (
        <span className="ticket-row-status ticket-row-status--confirm">
          {statusLabel}
        </span>
      )}
    </div>
  );
}

export function Ticket({
  copy,
  guideSlug,
  data,
  tag,
  lang,
}: {
  copy: TicketCopy;
  guideSlug: string;
  data: TicketData;
  tag: string;
  lang: Language;
}) {
  const [checked, setChecked] = useState([true, true, false, false, false, false]);
  const [storageLoaded, setStorageLoaded] = useState(false);
  useEffect(() => {
    const storageKey = `know-uganda:checklist:${guideSlug}`;
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(storageKey);

        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (
            Array.isArray(parsed) &&
            parsed.length === rowKeys.length &&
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
  }, [guideSlug]);

  useEffect(() => {
    if (!storageLoaded) {
      return;
    }

    try {
      const storageKey = `know-uganda:checklist:${guideSlug}`;
      window.localStorage.setItem(storageKey, JSON.stringify(checked));
    } catch {
      // Storage can be unavailable in private or restricted browsing modes.
    }
  }, [checked, guideSlug, storageLoaded]);

  return (
    <fieldset className="ticket">
      <legend className="visually-hidden">{copy.legend}</legend>
      <FlagStripe className="ticket-stripe" />
      <TicketBar label={copy.bar} tag={tag} />
      <h2 className="ticket-title">{copy.title}</h2>
      <div className="ticket-rows">
        {rowKeys.map((key, index) => (
          <TicketRow
            checked={checked[index]}
            key={key}
            label={copy.rowLabels[key]}
            statusLabel={
              data.rows[key] === "verified" ? copy.seeGuide : copy.statusConfirm
            }
            rowKey={key}
            statusBelow={key === "time" || key === "rejection" || key === "source"}
            href={
              data.rows[key] === "verified"
                ? `${localizedHref(lang, `/guides/${guideSlug}`)}#${key}`
                : undefined
            }
            seeGuide={copy.seeGuide}
            onChange={() =>
              setChecked((current) =>
                current.map((value, row) => (row === index ? !value : value)),
              )
            }
          />
        ))}
      </div>
      <p className="ticket-footer">{copy.footer}</p>
    </fieldset>
  );
}
