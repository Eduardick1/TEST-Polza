import { DomainValidationError } from "./domain-validation-error";

export interface NormalizedCity {
  readonly value: string;
  readonly aliasMatched: boolean;
}

const canonicalCities = [
  "Волгоград",
  "Воронеж",
  "Екатеринбург",
  "Казань",
  "Калуга",
  "Краснодар",
  "Москва",
  "Нижний Новгород",
  "Новосибирск",
  "Омск",
  "Пермь",
  "Ростов-на-Дону",
  "Самара",
  "Санкт-Петербург",
  "Сочи",
  "Тула",
  "Тюмень",
  "Уфа",
  "Челябинск",
  "Ярославль",
] as const;

const cityAliases = new Map<string, string>(
  canonicalCities.map((city) => [comparisonKey(city), city]),
);

cityAliases.set(comparisonKey("СПб"), "Санкт-Петербург");
cityAliases.set(comparisonKey("Санкт Петербург"), "Санкт-Петербург");
cityAliases.set(comparisonKey("Н. Новгород"), "Нижний Новгород");
cityAliases.set(comparisonKey("Ростов на Дону"), "Ростов-на-Дону");

/** Applies the normalization policy shared by ETL and search filters. */
export function normalizeText(value: string): string {
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ");
}

export function requiredText(value: string, field: string): string {
  const normalized = normalizeText(value);

  if (normalized.length === 0) {
    throw new DomainValidationError(
      "REQUIRED_TEXT_EMPTY",
      field,
      value,
      `${field} must not be empty after normalization.`,
    );
  }

  return normalized;
}

export function emptyToNull(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const normalized = normalizeText(value);
  return normalized.length === 0 ? null : normalized;
}

export function canonicalCity(value: string): NormalizedCity {
  const normalized = requiredText(value, "city");
  const canonical = cityAliases.get(comparisonKey(normalized));

  return {
    value: canonical ?? normalized,
    aliasMatched: canonical !== undefined,
  };
}

function comparisonKey(value: string): string {
  return normalizeText(value).toLocaleLowerCase("ru-RU");
}
