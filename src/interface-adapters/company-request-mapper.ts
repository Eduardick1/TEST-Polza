import {
  COMPANY_SORT_FIELDS,
  SORT_DIRECTIONS,
  type CompanySortField,
  type SearchCompaniesRequest,
  type SortDirection,
} from "@/application/models/company-search";

export type SearchParamValue = string | string[] | undefined;
export type CompanySearchParams = Readonly<Record<string, SearchParamValue>>;

/** Converts URL search parameters into the application request DTO. */
export class CompanyRequestMapper {
  fromSearchParams(params: CompanySearchParams): SearchCompaniesRequest {
    return {
      search: firstValue(params.search),
      city: firstValue(params.city),
      page: positiveInteger(firstValue(params.page)),
      pageSize: positiveInteger(firstValue(params.pageSize)),
      sort: sortField(firstValue(params.sort)),
      direction: sortDirection(firstValue(params.direction)),
    };
  }
}

function sortField(value: string | undefined): CompanySortField | undefined {
  return COMPANY_SORT_FIELDS.find((field) => field === value);
}

function sortDirection(value: string | undefined): SortDirection | undefined {
  return SORT_DIRECTIONS.find((direction) => direction === value);
}

function firstValue(value: SearchParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function positiveInteger(value: string | undefined): number | undefined {
  if (value === undefined || !/^\d+$/u.test(value)) {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
}
