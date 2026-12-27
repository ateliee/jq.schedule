import { describe, expect, it } from 'vitest';
import {
    buildCoverageReportMarkdown,
    buildLineExecutionMap,
    COMMENT_MARKER,
    computeDiffLineCoverage,
    formatLineRanges,
    parseDiffChangedLines,
} from '../.github/scripts/coverage-report.mjs';

describe('coverage-report script', () => {
    it('parses added and modified line numbers from unified=0 git diff', () => {
        const diff = [
            'diff --git a/src/ts/lib.ts b/src/ts/lib.ts',
            'index 1234567..89abcde 100644',
            '--- a/src/ts/lib.ts',
            '+++ b/src/ts/lib.ts',
            '@@ -10,0 +11,3 @@ export function foo() {',
            '+  line11',
            '+  line12',
            '+  line13',
            '@@ -25 +28 @@ export function bar() {',
            '-  old',
            '+  new',
            '@@ -40,2 +43,0 @@',
            '-  deleted1',
            '-  deleted2',
            'diff --git a/src/ts/removed.ts b/src/ts/removed.ts',
            '--- a/src/ts/removed.ts',
            '+++ /dev/null',
            '@@ -1,5 +0,0 @@',
        ].join('\n');

        const result = parseDiffChangedLines(diff);
        expect([...result.keys()]).toEqual(['src/ts/lib.ts']);
        expect([...result.get('src/ts/lib.ts')!]).toEqual([11, 12, 13, 28]);
    });

    it('formats line ranges compactly', () => {
        expect(formatLineRanges([])).toBe('-');
        expect(formatLineRanges([5, 1, 2, 3, 7, 8, 12])).toBe('1-3, 5, 7-8, 12');
    });

    it('computes diff line coverage and builds markdown with comment marker', () => {
        const headFinal = {
            '/repo/src/ts/lib.ts': {
                statementMap: {
                    0: { start: { line: 11 } },
                    1: { start: { line: 12 } },
                    2: { start: { line: 13 } },
                },
                s: { 0: 1, 1: 0, 2: 2 },
            },
        };
        const headSummary = {
            total: {
                lines: { total: 100, covered: 80, pct: 80 },
                statements: { total: 100, covered: 80, pct: 80 },
                functions: { total: 20, covered: 15, pct: 75 },
                branches: { total: 40, covered: 20, pct: 50 },
            },
            '/repo/src/ts/lib.ts': {
                lines: { total: 50, covered: 40, pct: 80 },
                statements: { total: 50, covered: 40, pct: 80 },
                functions: { total: 10, covered: 8, pct: 80 },
                branches: { total: 20, covered: 10, pct: 50 },
            },
        };
        const baseSummary = {
            total: {
                lines: { total: 100, covered: 75, pct: 75 },
                statements: { total: 100, covered: 75, pct: 75 },
                functions: { total: 20, covered: 15, pct: 75 },
                branches: { total: 40, covered: 22, pct: 55 },
            },
            '/repo/src/ts/lib.ts': {
                lines: { total: 50, covered: 35, pct: 70 },
                statements: { total: 50, covered: 35, pct: 70 },
                functions: { total: 10, covered: 8, pct: 80 },
                branches: { total: 20, covered: 12, pct: 60 },
            },
        };

        const lineMap = buildLineExecutionMap(headFinal['/repo/src/ts/lib.ts']);
        const diffCov = computeDiffLineCoverage(new Set([11, 12, 13, 99]), lineMap);
        expect(diffCov).toEqual({
            total: 3,
            covered: 2,
            pct: 66.67,
            uncoveredLines: [12],
        });

        const diffText = [
            '+++ b/src/ts/lib.ts',
            '@@ -10,0 +11,3 @@',
        ].join('\n');

        const md = buildCoverageReportMarkdown({
            headSummary,
            headFinal,
            baseSummary,
            diffText,
            repoRoot: '/repo',
            commitSha: '1234567890abcdef',
        });

        expect(md.startsWith(COMMENT_MARKER)).toBe(true);
        expect(md).toContain('| Lines | 80.00% | 80 / 100 | +5.00% |');
        expect(md).toContain('| Branches | 50.00% | 20 / 40 | -5.00% |');
        expect(md).toContain('| `src/ts/lib.ts` | 66.67% (2/3) |');
        expect(md).toContain('| 12 |');
        expect(md).toContain('Commit: `1234567`');
    });

    it('handles PRs with no changed covered source files and no base summary', () => {
        const md = buildCoverageReportMarkdown({
            headSummary: {
                total: {
                    lines: { total: 10, covered: 10, pct: 100 },
                    statements: { total: 10, covered: 10, pct: 100 },
                    functions: { total: 2, covered: 2, pct: 100 },
                    branches: { total: 4, covered: 4, pct: 100 },
                },
            },
            headFinal: {},
            baseSummary: null,
            diffText: '+++ b/README.md\n@@ -1 +1 @@',
            repoRoot: '/repo',
        });

        expect(md).toContain('No covered source files were changed in this PR.');
        expect(md).toContain('| Lines | 100.00% | 10 / 10 | - |');
    });
});
