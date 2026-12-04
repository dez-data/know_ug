"use client";

export function Checkbox({
  variant,
  checked = false,
  onChange,
}: {
  variant: "ticket" | "cover";
  checked?: boolean;
  onChange?: () => void;
}) {
  if (variant === "cover") {
    return <span className="cover-checkbox" aria-hidden="true" />;
  }

  return (
    <input
      className="ticket-checkbox"
      type="checkbox"
      checked={checked}
      onChange={onChange}
    />
  );
}
