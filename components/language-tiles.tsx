"use client";

import { usePathname, useRouter } from "next/navigation";
import english from "@/content/ui/en.json";
import { useLanguage } from "@/components/language-provider";
import { getLanguageName, languages, type Language } from "@/lib/languages";

export function LanguageTile({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      aria-pressed={selected}
      className="language-tile"
      onClick={onSelect}
      type="button"
    >
      {label}
    </button>
  );
}

export function LanguageTiles() {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const { language, selectLanguage } = useLanguage();

  function chooseLanguage(nextLanguage: Language) {
    const params = new URLSearchParams(window.location.search);
    params.set("lang", nextLanguage);
    selectLanguage(nextLanguage);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="language-tiles" role="group" aria-label={english["lang.group"]}>
      {languages.map((item) => (
        <LanguageTile
          key={item}
          label={getLanguageName(item)}
          selected={language === item}
          onSelect={() => chooseLanguage(item)}
        />
      ))}
    </div>
  );
}
