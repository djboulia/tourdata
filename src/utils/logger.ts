export class Logger {
  constructor(private readonly debugEnabled: boolean) {}

  log(str: string) {
    console.log(str);
  }

  debug(str: string) {
    if (this.debugEnabled) console.log('[DEBUG] ' + str);
  }

  error(str: string) {
    console.error(str);
  }
}
