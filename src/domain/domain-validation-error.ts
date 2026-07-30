export class DomainValidationError extends Error {
  constructor(
    readonly code: string,
    readonly field: string,
    readonly rawValue: unknown,
    message: string,
  ) {
    super(message);
    this.name = "DomainValidationError";
  }
}
