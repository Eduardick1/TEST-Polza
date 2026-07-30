import { DomainValidationError } from "./domain-validation-error";
import { Rating } from "./rating";
import { ReviewsCount } from "./reviews-count";

export interface CompanyInput {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly city: string;
  readonly address: string;
  readonly rating: number | null;
  readonly reviewsCount: number;
  readonly site: string | null;
  readonly phone: string | null;
}

export type CompanyDetails = Omit<CompanyInput, "id">;

/** Company aggregate with an immutable natural identifier. */
export class Company {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly category: string,
    readonly city: string,
    readonly address: string,
    readonly rating: Rating | null,
    readonly reviewsCount: ReviewsCount,
    readonly site: URL | null,
    readonly phone: string | null,
  ) {}

  static create(input: CompanyInput): Company {
    if (!/^c_\d{6}$/.test(input.id)) {
      throw new DomainValidationError(
        "COMPANY_ID_INVALID",
        "id",
        input.id,
        "Company id must match c_ followed by six digits.",
      );
    }

    assertRequiredText(input.name, "name");
    assertRequiredText(input.category, "category");
    assertRequiredText(input.city, "city");
    assertRequiredText(input.address, "address");

    const rating = input.rating === null ? null : Rating.create(input.rating);
    const reviewsCount = ReviewsCount.create(input.reviewsCount);
    const site = input.site === null ? null : parseWebsite(input.site);

    return new Company(
      input.id,
      input.name,
      input.category,
      input.city,
      input.address,
      rating,
      reviewsCount,
      site,
      input.phone,
    );
  }

  replaceDetails(details: CompanyDetails): Company {
    return Company.create({ id: this.id, ...details });
  }
}

function assertRequiredText(value: string, field: string): void {
  if (value.length === 0) {
    throw new DomainValidationError(
      "REQUIRED_TEXT_EMPTY",
      field,
      value,
      `${field} must not be empty.`,
    );
  }
}

function parseWebsite(value: string): URL {
  try {
    const url = new URL(value);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("Unsupported protocol");
    }

    return url;
  } catch {
    throw new DomainValidationError(
      "SITE_URL_INVALID",
      "site",
      value,
      "Site must be an absolute HTTP or HTTPS URL.",
    );
  }
}
