/** An error whose message can be shown to the person using the table. */
export class TableError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
