/**
 * One-line JSON logs. Cloud Run and Cloud Logging read `severity` and `message`, so each event is
 * searchable without a logging library. Fields must never contain personal data or secrets.
 */
type Severity = "INFO" | "WARNING" | "ERROR";
type Fields = Readonly<Record<string, string | number | boolean | null>>;

const WRITERS: Record<Severity, (line: string) => void> = {
  INFO: (line) => {
    console.info(line);
  },
  WARNING: (line) => {
    console.warn(line);
  },
  ERROR: (line) => {
    console.error(line);
  },
};

function write(severity: Severity, message: string, fields: Fields): void {
  WRITERS[severity](JSON.stringify({ severity, message, ...fields }));
}

/** The only place the server writes to the console. */
export const logger = {
  info: (message: string, fields: Fields = {}): void => {
    write("INFO", message, fields);
  },
  warn: (message: string, fields: Fields = {}): void => {
    write("WARNING", message, fields);
  },
  error: (message: string, fields: Fields = {}): void => {
    write("ERROR", message, fields);
  },
};
