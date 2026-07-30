import Link from "next/link";

import {
  DEFAULT_COMPANY_SORT,
  DEFAULT_SORT_DIRECTION,
  type CompanyDto,
  type CompanySortField,
  type SortDirection,
} from "@/application/models/company-search";
import { createSearchCompaniesUseCase } from "@/infrastructure/composition/search-companies";
import {
  CompanyRequestMapper,
  type CompanySearchParams,
} from "@/interface-adapters/company-request-mapper";

import { SearchInput } from "./search-input";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

interface CompaniesPageProps {
  readonly searchParams: Promise<CompanySearchParams>;
}

export default async function CompaniesPage({ searchParams }: CompaniesPageProps) {
  const params = await searchParams;
  const request = new CompanyRequestMapper().fromSearchParams(params);
  const currentPage = request.page ?? 1;
  const currentSort = request.sort ?? DEFAULT_COMPANY_SORT;
  const currentDirection = request.direction ?? DEFAULT_SORT_DIRECTION;
  const useCase = createSearchCompaniesUseCase();
  const result = await useCase.execute({ ...request, pageSize: PAGE_SIZE });
  const totalPages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const initialQuery = toQueryString(params);

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Outreach workspace
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-950">Компании</h1>
            <p className="mt-1 text-sm text-slate-600">
              Найдено: <span className="font-semibold text-slate-900">{result.total}</span>
            </p>
          </div>
          <Link className="text-sm font-medium text-slate-600 hover:text-slate-950" href="/">
            На главную
          </Link>
        </div>
      </header>

      <form
        action="/companies"
        className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1fr)_minmax(14rem,20rem)_auto]"
        method="get"
      >
        <div>
          <label
            className="mb-1.5 block text-sm font-medium text-slate-700"
            htmlFor="company-search"
          >
            Поиск по названию
          </label>
          <SearchInput initialQuery={initialQuery} initialValue={request.search ?? ""} />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="company-city">
            Город
          </label>
          <select
            className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            defaultValue={request.city ?? ""}
            id="company-city"
            name="city"
          >
            <option value="">Все города</option>
            {result.cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <input name="page" type="hidden" value="1" />
        <input name="sort" type="hidden" value={currentSort} />
        <input name="direction" type="hidden" value={currentDirection} />
        <button
          className="h-10 self-end rounded-md bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
          type="submit"
        >
          Применить
        </button>
      </form>

      {result.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="text-lg font-semibold text-slate-800">Ничего не найдено</p>
          <p className="mt-1 text-sm text-slate-500">Измените поиск или фильтр по городу.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-[1150px] w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <SortableHeaderCell
                  city={request.city}
                  currentDirection={currentDirection}
                  currentSort={currentSort}
                  field="name"
                  label="Название"
                  search={request.search}
                />
                <SortableHeaderCell
                  city={request.city}
                  currentDirection={currentDirection}
                  currentSort={currentSort}
                  field="category"
                  label="Категория"
                  search={request.search}
                />
                <SortableHeaderCell
                  city={request.city}
                  currentDirection={currentDirection}
                  currentSort={currentSort}
                  field="city"
                  label="Город"
                  search={request.search}
                />
                <HeaderCell>Адрес</HeaderCell>
                <SortableHeaderCell
                  city={request.city}
                  currentDirection={currentDirection}
                  currentSort={currentSort}
                  field="rating"
                  label="Рейтинг"
                  search={request.search}
                />
                <SortableHeaderCell
                  city={request.city}
                  currentDirection={currentDirection}
                  currentSort={currentSort}
                  field="reviewsCount"
                  label="Отзывы"
                  search={request.search}
                />
                <HeaderCell>Сайт</HeaderCell>
                <HeaderCell>Телефон</HeaderCell>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.items.map((company) => (
                <CompanyRow company={company} key={company.id} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        city={request.city}
        currentPage={currentPage}
        direction={currentDirection}
        search={request.search}
        sort={currentSort}
        totalPages={totalPages}
      />
    </main>
  );
}

function HeaderCell({ children }: { readonly children: React.ReactNode }) {
  return (
    <th className="whitespace-nowrap px-4 py-3 font-semibold" scope="col">
      {children}
    </th>
  );
}

interface SortableHeaderCellProps {
  readonly field: CompanySortField;
  readonly label: string;
  readonly currentSort: CompanySortField;
  readonly currentDirection: SortDirection;
  readonly search?: string;
  readonly city?: string;
}

function SortableHeaderCell({
  field,
  label,
  currentSort,
  currentDirection,
  search,
  city,
}: SortableHeaderCellProps) {
  const isActive = currentSort === field;
  const nextDirection: SortDirection = isActive && currentDirection === "asc" ? "desc" : "asc";
  const ariaSort = isActive ? (currentDirection === "asc" ? "ascending" : "descending") : "none";
  const indicator = isActive ? (currentDirection === "asc" ? "↑" : "↓") : "↕";

  return (
    <th aria-sort={ariaSort} className="whitespace-nowrap font-semibold" scope="col">
      <Link
        aria-label={`${label}: сортировать по ${nextDirection === "asc" ? "возрастанию" : "убыванию"}`}
        className="flex w-full items-center gap-1.5 px-4 py-3 transition hover:bg-slate-200 hover:text-slate-950 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-slate-400"
        href={sortHref(field, nextDirection, search, city)}
      >
        <span>{label}</span>
        <span aria-hidden="true" className={isActive ? "text-slate-950" : "text-slate-400"}>
          {indicator}
        </span>
      </Link>
    </th>
  );
}

function CompanyRow({ company }: { readonly company: CompanyDto }) {
  return (
    <tr className="align-top text-slate-700 transition hover:bg-slate-50">
      <td className="px-4 py-3 font-semibold text-slate-950">{company.name}</td>
      <td className="px-4 py-3">{company.category}</td>
      <td className="whitespace-nowrap px-4 py-3">{company.city}</td>
      <td className="max-w-xs px-4 py-3">{company.address}</td>
      <td className="px-4 py-3 tabular-nums">{company.rating?.toFixed(1) ?? "—"}</td>
      <td className="px-4 py-3 tabular-nums">{company.reviewsCount}</td>
      <td className="px-4 py-3">
        {company.site === null ? (
          "—"
        ) : (
          <a
            className="font-medium text-blue-700 underline decoration-blue-200 underline-offset-2 hover:text-blue-900"
            href={company.site}
            rel="noopener noreferrer"
            target="_blank"
          >
            Открыть
          </a>
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-3">{company.phone ?? "—"}</td>
    </tr>
  );
}

interface PaginationProps {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly search?: string;
  readonly city?: string;
  readonly sort: CompanySortField;
  readonly direction: SortDirection;
}

function Pagination({ currentPage, totalPages, search, city, sort, direction }: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Пагинация компаний"
      className="mt-6 flex items-center justify-between gap-4 text-sm"
    >
      {currentPage > 1 ? (
        <Link
          className="rounded-md border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
          href={pageHref(currentPage - 1, search, city, sort, direction)}
        >
          ← Назад
        </Link>
      ) : (
        <span />
      )}
      <span className="text-slate-600">
        Страница <strong className="text-slate-900">{currentPage}</strong> из {totalPages}
      </span>
      {currentPage < totalPages ? (
        <Link
          className="rounded-md border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
          href={pageHref(currentPage + 1, search, city, sort, direction)}
        >
          Вперёд →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

function pageHref(
  page: number,
  search: string | undefined,
  city: string | undefined,
  sort: CompanySortField,
  direction: SortDirection,
): string {
  const params = new URLSearchParams();

  if (search) {
    params.set("search", search);
  }

  if (city) {
    params.set("city", city);
  }

  params.set("page", String(page));
  params.set("sort", sort);
  params.set("direction", direction);
  return `/companies?${params.toString()}`;
}

function sortHref(
  sort: CompanySortField,
  direction: SortDirection,
  search?: string,
  city?: string,
): string {
  const params = new URLSearchParams();

  if (search) {
    params.set("search", search);
  }

  if (city) {
    params.set("city", city);
  }

  params.set("sort", sort);
  params.set("direction", direction);
  return `/companies?${params.toString()}`;
}

function toQueryString(params: CompanySearchParams): string {
  const query = new URLSearchParams();

  for (const [key, rawValue] of Object.entries(params)) {
    const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;

    if (value !== undefined) {
      query.set(key, value);
    }
  }

  return query.toString();
}
