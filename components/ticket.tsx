"use client";

import { useEffect, useState } from "react";
import english from "@/content/ui/en.json";
import type { GuideSectionKey } from "@/content/guides";
import { Checkbox } from "@/components/checkbox";
import { FlagStripe } from "@/components/shared-layout";

const guideSlug = "apply-national-id";
const storageKey = `know-uganda:checklist:${guideSlug}`;
const labels: GuideSectionKey[] = [
  "bring",
  "fees",
  "where",
  "time",
  "rejection",
  "source",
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
  label,
  checked,
  onChange,
  rowKey,
  statusBelow = false,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  rowKey: GuideSectionKey;
  statusBelow?: boolean;
}) {
  return (
    <label
      className={`ticket-row ticket-row--${rowKey}${statusBelow ? " ticket-row--status-below" : ""}`}
    >
      <Checkbox variant="ticket" checked={checked} onChange={onChange} />
      <span className="ticket-row-label">{label}</span>
      <span className="ticket-row-status">{english["status.confirm"]}</span>
    </label>
  );
}

export function Ticket() {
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
            parsed.length === labels.length &&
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
      <legend className="visually-hidden">{english["ticket.legend"]}</legend>
      <FlagStripe className="ticket-stripe" />
      <TicketBar label={english["ticket.bar"]} tag={english["ticket.tag"]} />
      <h2 className="ticket-title">{english["ticket.title"]}</h2>
      <div className="ticket-rows">
        {labels.map((key, index) => (
          <TicketRow
            checked={checked[index]}
            key={key}
            label={english[`six.${key}`]}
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
      <p className="ticket-footer">{english["ticket.footer"]}</p>
    </fieldset>
  );
}
