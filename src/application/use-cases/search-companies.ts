import {
  DEFAULT_COMPANY_SORT,
  DEFAULT_SORT_DIRECTION,
  SearchCompaniesRequest,
  SearchCompaniesResponse,
} from "@/application/models/company-search";
import type { CompanyDtoMapperPort } from "@/application/ports/company-dto-mapper";
import type { CompanyRepository } from "@/application/ports/company-repository";
import { canonicalCity, normalizeText } from "@/domain/normalization-rules";

const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;

/** Server-side company search orchestration with no SQL knowledge. */
export class SearchCompaniesUseCase {
  constructor(
    private readonly repository: CompanyRepository,
    private readonly mapper: CompanyDtoMapperPort,
  ) {}

  async execute(params: SearchCompaniesRequest): Promise<SearchCompaniesResponse> {
    const page = positiveIntegerOr(params.page, 1);
    const pageSize = Math.min(positiveIntegerOr(params.pageSize, DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);
    const normalizedSearch = optionalNormalizedText(params.search);
    const normalizedCity = optionalNormalizedCity(params.city);
    const result = await this.repository.search({
      search: normalizedSearch,
      canonicalCity: normalizedCity,
      sort: params.sort ?? DEFAULT_COMPANY_SORT,
      direction: params.direction ?? DEFAULT_SORT_DIRECTION,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    return {
      items: result.items.map((company) => this.mapper.toDto(company)),
      total: result.total,
      cities: result.cities,
    };
  }
}

function positiveIntegerOr(value: number | undefined, fallback: number): number {
  return Number.isInteger(value) && (value ?? 0) > 0 ? (value as number) : fallback;
}

function optionalNormalizedText(value: string | undefined): string | null {
  if (value === undefined) {
    return null;
  }

  const normalized = normalizeText(value);
  return normalized.length === 0 ? null : normalized;
}

function optionalNormalizedCity(value: string | undefined): string | null {
  const normalized = optionalNormalizedText(value);
  return normalized === null ? null : canonicalCity(normalized).value;
}
