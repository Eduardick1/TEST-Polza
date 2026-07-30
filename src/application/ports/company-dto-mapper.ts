import type { CompanyDto } from "@/application/models/company-search";
import type { Company } from "@/domain/company";

/** Output mapper port that keeps use cases independent from presentation code. */
export interface CompanyDtoMapperPort {
  toDto(company: Company): CompanyDto;
}
