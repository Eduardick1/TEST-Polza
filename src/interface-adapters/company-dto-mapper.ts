import type { CompanyDto } from "@/application/models/company-search";
import type { CompanyDtoMapperPort } from "@/application/ports/company-dto-mapper";
import type { Company } from "@/domain/company";

/** Maps domain entities to serializable application DTOs. */
export class CompanyDtoMapper implements CompanyDtoMapperPort {
  toDto(company: Company): CompanyDto {
    return {
      id: company.id,
      name: company.name,
      category: company.category,
      city: company.city,
      address: company.address,
      rating: company.rating?.value() ?? null,
      reviewsCount: company.reviewsCount.value(),
      site: company.site?.toString() ?? null,
      phone: company.phone,
    };
  }
}
