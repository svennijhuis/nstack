import { GitError } from "./git.mjs";

export const EXIT_USAGE = 2;

export class UsageError extends Error {}

export function parseFlags(args, { values = {}, switches = {}, lists = [] }, defaults) {
  const options = { ...defaults };
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    if (flag === "--help" || flag === "-h") throw new HelpRequest();
    if (switches[flag]) {
      options[switches[flag][0]] = switches[flag][1];
    } else if (values[flag]) {
      const value = args[(index += 1)];
      if (value === undefined) throw new UsageError(`${flag} needs a value`);
      const key = values[flag];
      options[key] = lists.includes(key) ? [...options[key], value] : value;
    } else {
      throw new UsageError(`unknown option: ${flag}`);
    }
  }
  return options;
}

class HelpRequest extends Error {}

export function runCli(usage, main) {
  const argv = process.argv.slice(2);
  try {
    if (argv.some((arg) => arg === "--help" || arg === "-h")) throw new HelpRequest();
    return main(argv);
  } catch (error) {
    if (error instanceof HelpRequest) {
      process.stdout.write(`${usage}\n`);
      return 0;
    }
    if (error instanceof UsageError) {
      process.stderr.write(`${error.message}\n\n${usage}\n`);
      return EXIT_USAGE;
    }
    if (error instanceof GitError) {
      process.stderr.write(`${error.message}\n`);
      return EXIT_USAGE;
    }
    throw error;
  }
}
