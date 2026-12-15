/** One cell's subject. In the chemistry preset an entry is a chemical element. */
export interface Entry {
  id: string;
  number: number;
  symbol: string;
  name: string;
  /** Free-form content for templates and detail dialogs. */
  data?: Record<string, unknown>;
}

export interface Position {
  col: number;
  row: number;
}

/** A decorative placeholder on the grid, e.g. "57-71". */
export interface Gap {
  label: string;
  position: Position;
}
