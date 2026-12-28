/** A problem the person filling in the form can fix. `field` is the form field it belongs to. */
export class FormError extends Error {
  field?: string;
  status: number;
  constructor(message: string, field?: string, status = 400) {
    super(message);
    this.name = "FormError";
    this.field = field;
    this.status = status;
  }
}
