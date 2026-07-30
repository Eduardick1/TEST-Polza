import { SearchCompaniesUseCase } from "@/application/use-cases/search-companies";
import { pool } from "@/infrastructure/db/pool";
import { PgCompanyRepository } from "@/infrastructure/repositories/pg-company-repository";
import { CompanyDtoMapper } from "@/interface-adapters/company-dto-mapper";

/** Infrastructure composition root for the /companies server route. */
export function createSearchCompaniesUseCase(): SearchCompaniesUseCase {
  return new SearchCompaniesUseCase(new PgCompanyRepository(pool), new CompanyDtoMapper());
}
