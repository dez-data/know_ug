"use client";

import { useEffect, useState } from "react";
import type { GuideSectionKey } from "@/lib/guides";
import { Checkbox } from "@/components/checkbox";
import { FlagStripe } from "@/components/shared-layout";

type TicketSectionKey = GuideSectionKey | "source";

const guideSlug = "apply-national-id";
const storageKey = `know-uganda:checklist:${guideSlug}`;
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
  tag: string;
  title: string;
  footer: string;
  statusConfirm: string;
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
}: {
  label: string;
  statusLabel: string;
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
      <span className="ticket-row-status">{statusLabel}</span>
    </label>
  );
}

export function Ticket({ copy }: { copy: TicketCopy }) {
  const [checked, setChecked] = useState([true, true, false, false, false, false]);
  const [storageLoaded, setStorageLoaded] = useState(false);
  useEffect(() => {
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
      <legend className="visually-hidden">{copy.legend}</legend>
      <FlagStripe className="ticket-stripe" />
      <TicketBar label={copy.bar} tag={copy.tag} />
      <h2 className="ticket-title">{copy.title}</h2>
      <div className="ticket-rows">
        {rowKeys.map((key, index) => (
          <TicketRow
            checked={checked[index]}
            key={key}
            label={copy.rowLabels[key]}
            statusLabel={copy.statusConfirm}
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
      <p className="ticket-footer">{copy.footer}</p>
    </fieldset>
  );
}
