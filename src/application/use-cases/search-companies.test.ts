import { describe, expect, it, vi } from "vitest";

import type { CompanyRepository } from "@/application/ports/company-repository";
import { Company } from "@/domain/company";
import { CompanyDtoMapper } from "@/interface-adapters/company-dto-mapper";

import { SearchCompaniesUseCase } from "./search-companies";

describe("SearchCompaniesUseCase", () => {
  it("normalizes filters and converts page to limit and offset", async () => {
    const search = vi.fn<CompanyRepository["search"]>(async () => ({
      items: [
        Company.create({
          id: "c_000001",
          name: "Компания",
          category: "Услуги",
          city: "Санкт-Петербург",
          address: "Адрес",
          rating: 4.5,
          reviewsCount: 10,
          site: null,
          phone: null,
        }),
      ],
      total: 1,
      cities: ["Москва", "Санкт-Петербург"],
    }));
    const repository: CompanyRepository = {
      upsertMany: vi.fn<CompanyRepository["upsertMany"]>(),
      search,
    };
    const useCase = new SearchCompaniesUseCase(repository, new CompanyDtoMapper());

    const result = await useCase.execute({
      search: "  Компания  ",
      city: " Санкт   Петербург ",
      page: 3,
      pageSize: 25,
    });

    expect(search).toHaveBeenCalledWith({
      search: "Компания",
      canonicalCity: "Санкт-Петербург",
      sort: "name",
      direction: "asc",
      limit: 25,
      offset: 50,
    });
    expect(result).toMatchObject({
      total: 1,
      cities: ["Москва", "Санкт-Петербург"],
      items: [{ id: "c_000001", rating: 4.5, reviewsCount: 10 }],
    });
  });

  it("passes an allowed sort field and direction to the repository", async () => {
    const search = vi.fn<CompanyRepository["search"]>(async () => ({
      items: [],
      total: 0,
      cities: [],
    }));
    const repository: CompanyRepository = {
      upsertMany: vi.fn<CompanyRepository["upsertMany"]>(),
      search,
    };
    const useCase = new SearchCompaniesUseCase(repository, new CompanyDtoMapper());

    await useCase.execute({ sort: "rating", direction: "desc" });

    expect(search).toHaveBeenCalledWith(
      expect.objectContaining({
        sort: "rating",
        direction: "desc",
      }),
    );
  });
});
