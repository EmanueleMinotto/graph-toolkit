import { describe, expect, it } from 'vitest';
import { run } from './index.js';

interface Seen {
  out: string;
  err: string;
  reads: readonly (string | undefined)[];
}

const exec = (
  argv: readonly string[],
  readInput: (path: string | undefined) => string = () => '',
): Seen & { code: number } => {
  const seen: Seen = { out: '', err: '', reads: [] };
  const code = run(argv, {
    readInput: (path) => {
      seen.reads = [...seen.reads, path];

      return readInput(path);
    },
    out: (text) => {
      seen.out += text;
    },
    err: (text) => {
      seen.err += text;
    },
  });

  return { code, ...seen };
};

const FAILING: readonly (readonly string[])[] = [
  [],
  ['bogus'],
  ['--unknown-flag'],
  ['convert', '--from'],
  ['convert', '--from', 'json'],
  ['info', '--from', 'nope'],
  ['generate', 'blob', '3', '--to', 'json'],
  ['generate', 'path', '3'],
];

describe('graph-toolkit cli hardening', () => {
  it.each(FAILING)(
    'fails on %j with exit code 1, a message on stderr and nothing on stdout',
    (...argv) => {
      const result = exec(argv);

      expect(result.code).toBe(1);
      expect(result.out).toBe('');
      expect(result.err.length).toBeGreaterThan(0);
      expect(result.err.endsWith('\n')).toBe(true);
    },
  );

  it('writes nothing to stderr when a command succeeds', () => {
    expect(exec(['generate', 'path', '3', '--to', 'json']).err).toBe('');
    expect(exec(['info', '--from', 'edgelist'], () => 'a,b,1\n').err).toBe('');
  });

  it('reads the file named on the command line, and standard input when none is given', () => {
    const json = '{"directed":false,"vertices":[],"edges":[]}';

    expect(exec(['info', '--from', 'json', 'graph.json'], () => json).reads).toEqual([
      'graph.json',
    ]);

    expect(exec(['info', '--from', 'json'], () => json).reads).toEqual([undefined]);

    expect(
      exec(['convert', '--from', 'json', '--to', 'dot', 'graph.json'], () => json).reads,
    ).toEqual(['graph.json']);
  });

  it('never reads input when generating', () => {
    expect(exec(['generate', 'cycle', '4', '--to', 'json']).reads).toEqual([]);
  });

  it('validates the formats before reading any input', () => {
    expect(exec(['convert', '--from', 'json', '--to', 'nope']).reads).toEqual([]);
    expect(exec(['info', '--from', 'nope']).reads).toEqual([]);
  });

  it('reports a failing read, such as a missing file, as an error message', () => {
    const result = exec(['info', '--from', 'json', 'missing.json'], () => {
      throw new Error("ENOENT: no such file or directory, open 'missing.json'");
    });

    expect(result.code).toBe(1);
    expect(result.out).toBe('');
    expect(result.err).toBe("ENOENT: no such file or directory, open 'missing.json'\n");
  });

  it('rejects a truncated JSON document without writing anything to stdout', () => {
    const result = exec(['info', '--from', 'json'], () => '{"directed":');

    expect(result.code).toBe(1);
    expect(result.out).toBe('');
  });
});
