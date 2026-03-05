// ANSI colors referencing standard output variables
const COLORS = {
  reset: '\x1b[0m',
  info: '\x1b[36m', // Cyan
  warn: '\x1b[33m', // Yellow
  error: '\x1b[31m', // Red
  debug: '\x1b[90m', // Gray
};

export class Logger {
  private isDebugMode: boolean;

  constructor(debug: boolean = false) {
    this.isDebugMode = debug;
  }

  private log(level: keyof typeof COLORS, message: string, ...args: unknown[]) {
    const timestamp = new Date().toISOString();
    const prefix = `[gateway-pulse]`;
    const color = COLORS[level];
    
    // Explicitly write color codes directly to console output buffer
    if (args.length > 0) {
      console.log(`${color}${prefix} [${level.toUpperCase()}] ${message}${COLORS.reset}`, ...args);
    } else {
      console.log(`${color}${prefix} [${level.toUpperCase()}] ${message}${COLORS.reset}`);
    }
  }

  public info(message: string, ...args: unknown[]): void {
    this.log('info', message, ...args);
  }

  public warn(message: string, ...args: unknown[]): void {
    this.log('warn', message, ...args);
  }

  public error(message: string, ...args: unknown[]): void {
    this.log('error', message, ...args);
  }

  public debug(message: string, ...args: unknown[]): void {
    if (this.isDebugMode) {
      this.log('debug', message, ...args);
    }
  }
}
