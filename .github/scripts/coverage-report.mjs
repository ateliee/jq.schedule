import fs from 'node:fs';
import path from 'node:path';

export const COMMENT_MARKER = '<!-- coverage-report-comment -->';

/**
 * Normalize file path separators to POSIX style and make relative to repoRoot.
 */
export function normalizeRepoPath(filePath, repoRoot) {
    const normalizedRoot = repoRoot ? path.resolve(repoRoot) : process.cwd();
    const resolved = path.isAbsolute(filePath)
        ? filePath
        : path.resolve(normalizedRoot, filePath);
    const relative = path.relative(normalizedRoot, resolved);
    return relative.split(path.sep).join('/');
}

/**
 * Parse `git diff --unified=0` output and return added/modified line numbers per file.
 * @param {string} diffText
 * @returns {Map<string, Set<number>>}
 */
export function parseDiffChangedLines(diffText) {
    const changedLinesByFile = new Map();
    if (!diffText) {
        return changedLinesByFile;
    }

    let currentFile = null;
    const lines = diffText.split(/\r?\n/);

    for (const line of lines) {
        if (line.startsWith('+++ ')) {
            const target = line.slice(4).trim();
            if (target === '/dev/null') {
                currentFile = null;
            } else {
                currentFile = target.startsWith('b/') ? target.slice(2) : target;
                if (!changedLinesByFile.has(currentFile)) {
                    changedLinesByFile.set(currentFile, new Set());
                }
            }
            continue;
        }

        if (line.startsWith('@@ ') && currentFile) {
            const match = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
            if (!match) {
                continue;
            }
            const start = Number(match[1]);
            const count = match[2] === undefined ? 1 : Number(match[2]);
            const fileSet = changedLinesByFile.get(currentFile);
            for (let i = 0; i < count; i++) {
                fileSet.add(start + i);
            }
        }
    }

    return changedLinesByFile;
}

/**
 * Compress sorted line numbers into compact ranges (e.g., [1, 2, 3, 5] -> "1-3, 5").
 * @param {number[]} lineNumbers
 * @returns {string}
 */
export function formatLineRanges(lineNumbers) {
    if (!lineNumbers || lineNumbers.length === 0) {
        return '-';
    }
    const sorted = [...new Set(lineNumbers)].sort((a, b) => a - b);
    const ranges = [];
    let rangeStart = sorted[0];
    let rangeEnd = sorted[0];

    for (let i = 1; i < sorted.length; i++) {
        const current = sorted[i];
        if (current === rangeEnd + 1) {
            rangeEnd = current;
        } else {
            ranges.push(rangeStart === rangeEnd ? `${rangeStart}` : `${rangeStart}-${rangeEnd}`);
            rangeStart = current;
            rangeEnd = current;
        }
    }
    ranges.push(rangeStart === rangeEnd ? `${rangeStart}` : `${rangeStart}-${rangeEnd}`);
    return ranges.join(', ');
}

/**
 * Build line execution map (line -> boolean covered) from Istanbul/V8 coverage-final entry.
 * @param {object} fileCoverage
 * @returns {Map<number, boolean>}
 */
export function buildLineExecutionMap(fileCoverage) {
    const lineStatus = new Map();
    if (!fileCoverage || !fileCoverage.statementMap || !fileCoverage.s) {
        return lineStatus;
    }

    for (const [stmtId, loc] of Object.entries(fileCoverage.statementMap)) {
        const startLine = loc?.start?.line;
        if (typeof startLine !== 'number') {
            continue;
        }
        const hits = Number(fileCoverage.s[stmtId] ?? 0);
        const isCovered = hits > 0;
        const previous = lineStatus.get(startLine);
        if (previous === undefined) {
            lineStatus.set(startLine, isCovered);
        } else {
            lineStatus.set(startLine, previous && isCovered);
        }
    }

    return lineStatus;
}

/**
 * Compute coverage stats for changed lines in a file.
 * @param {Set<number>} changedLines
 * @param {Map<number, boolean>} lineExecutionMap
 * @returns {{ total: number, covered: number, pct: number | null, uncoveredLines: number[] }}
 */
export function computeDiffLineCoverage(changedLines, lineExecutionMap) {
    if (!changedLines || changedLines.size === 0) {
        return { total: 0, covered: 0, pct: null, uncoveredLines: [] };
    }

    let total = 0;
    let covered = 0;
    const uncoveredLines = [];

    for (const line of [...changedLines].sort((a, b) => a - b)) {
        if (!lineExecutionMap.has(line)) {
            continue;
        }
        total += 1;
        if (lineExecutionMap.get(line)) {
            covered += 1;
        } else {
            uncoveredLines.push(line);
        }
    }

    const pct = total === 0 ? null : Number(((covered / total) * 100).toFixed(2));
    return { total, covered, pct, uncoveredLines };
}

function formatPct(pct) {
    if (typeof pct !== 'number' || Number.isNaN(pct)) {
        return 'N/A';
    }
    return `${pct.toFixed(2)}%`;
}

function formatDelta(headPct, basePct) {
    if (typeof headPct !== 'number' || typeof basePct !== 'number') {
        return '-';
    }
    const diff = headPct - basePct;
    const sign = diff > 0 ? '+' : '';
    return `${sign}${diff.toFixed(2)}%`;
}

function formatMetricCell(headMetric, baseMetric) {
    if (!headMetric) {
        return 'N/A';
    }
    const baseText = `${formatPct(headMetric.pct)} (${headMetric.covered}/${headMetric.total})`;
    if (!baseMetric || typeof baseMetric.pct !== 'number') {
        return baseText;
    }
    const delta = headMetric.pct - baseMetric.pct;
    if (Math.abs(delta) < 0.005) {
        return baseText;
    }
    const sign = delta > 0 ? '+' : '';
    return `${baseText} (${sign}${delta.toFixed(2)}%)`;
}

function normalizeSummaryMap(summaryJson, repoRoot) {
    const map = new Map();
    if (!summaryJson) {
        return map;
    }
    for (const [key, value] of Object.entries(summaryJson)) {
        if (key === 'total') {
            map.set('total', value);
        } else {
            map.set(normalizeRepoPath(key, repoRoot), value);
        }
    }
    return map;
}

function normalizeFinalMap(finalJson, repoRoot) {
    const map = new Map();
    if (!finalJson) {
        return map;
    }
    for (const [key, value] of Object.entries(finalJson)) {
        map.set(normalizeRepoPath(key, repoRoot), value);
    }
    return map;
}

/**
 * Build the PR coverage report markdown body.
 */
export function buildCoverageReportMarkdown({
    headSummary,
    headFinal,
    baseSummary = null,
    diffText = '',
    repoRoot = process.cwd(),
    commitSha = ''
}) {
    const headSummaryMap = normalizeSummaryMap(headSummary, repoRoot);
    const baseSummaryMap = normalizeSummaryMap(baseSummary, repoRoot);
    const headFinalMap = normalizeFinalMap(headFinal, repoRoot);
    const changedLinesByFile = parseDiffChangedLines(diffText);

    const headTotal = headSummaryMap.get('total') ?? {};
    const baseTotal = baseSummaryMap.get('total') ?? null;

    const lines = [
        COMMENT_MARKER,
        '## 📊 Coverage Report',
        '',
        '### Summary',
        '',
        '| Metric | Coverage | Covered / Total | Diff vs Base |',
        '| :--- | :---: | :---: | :---: |'
    ];

    const metrics = [
        ['Lines', 'lines'],
        ['Statements', 'statements'],
        ['Functions', 'functions'],
        ['Branches', 'branches']
    ];

    for (const [label, key] of metrics) {
        const h = headTotal[key];
        const b = baseTotal ? baseTotal[key] : null;
        const pct = h ? formatPct(h.pct) : 'N/A';
        const counts = h ? `${h.covered} / ${h.total}` : 'N/A';
        const delta = h && b ? formatDelta(h.pct, b.pct) : '-';
        lines.push(`| ${label} | ${pct} | ${counts} | ${delta} |`);
    }

    lines.push('');
    lines.push('### Changed Files (PR Diff)');
    lines.push('');

    const changedCoveredFiles = [...changedLinesByFile.keys()]
        .filter((file) => headSummaryMap.has(file) || headFinalMap.has(file))
        .sort();

    if (changedCoveredFiles.length === 0) {
        lines.push('No covered source files were changed in this PR.');
    } else {
        lines.push('| File | Diff Lines | Lines | Branches | Functions | Statements | Uncovered Diff Lines |');
        lines.push('| :--- | :---: | :---: | :---: | :---: | :---: | :--- |');

        for (const file of changedCoveredFiles) {
            const changedLines = changedLinesByFile.get(file);
            const lineExecMap = buildLineExecutionMap(headFinalMap.get(file));
            const diffCov = computeDiffLineCoverage(changedLines, lineExecMap);
            const diffCol = diffCov.pct === null
                ? 'N/A (0/0)'
                : `${formatPct(diffCov.pct)} (${diffCov.covered}/${diffCov.total})`;

            const hFile = headSummaryMap.get(file);
            const bFile = baseSummaryMap.get(file);
            const linesCol = formatMetricCell(hFile?.lines, bFile?.lines);
            const branchesCol = formatMetricCell(hFile?.branches, bFile?.branches);
            const funcsCol = formatMetricCell(hFile?.functions, bFile?.functions);
            const stmtsCol = formatMetricCell(hFile?.statements, bFile?.statements);
            const uncoveredCol = formatLineRanges(diffCov.uncoveredLines);

            lines.push(`| \`${file}\` | ${diffCol} | ${linesCol} | ${branchesCol} | ${funcsCol} | ${stmtsCol} | ${uncoveredCol} |`);
        }
    }

    const allFiles = [...headSummaryMap.keys()].filter((k) => k !== 'total').sort();
    if (allFiles.length > 0) {
        lines.push('');
        lines.push('<details>');
        lines.push('<summary>All Files Coverage</summary>');
        lines.push('');
        lines.push('| File | Lines | Branches | Functions | Statements |');
        lines.push('| :--- | :---: | :---: | :---: | :---: |');
        for (const file of allFiles) {
            const hFile = headSummaryMap.get(file);
            const bFile = baseSummaryMap.get(file);
            lines.push(
                `| \`${file}\` | ${formatMetricCell(hFile?.lines, bFile?.lines)} | `
                + `${formatMetricCell(hFile?.branches, bFile?.branches)} | `
                + `${formatMetricCell(hFile?.functions, bFile?.functions)} | `
                + `${formatMetricCell(hFile?.statements, bFile?.statements)} |`
            );
        }
        lines.push('');
        lines.push('</details>');
    }

    if (commitSha) {
        lines.push('');
        lines.push(`<sub>Commit: \`${commitSha.slice(0, 7)}\`</sub>`);
    }

    return lines.join('\n');
}

export function loadJsonIfExists(filePath) {
    if (!filePath || !fs.existsSync(filePath)) {
        return null;
    }
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}
