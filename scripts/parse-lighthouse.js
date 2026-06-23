/**
 * parse-lighthouse.js
 * Parse a Lighthouse JSON report and extract scores, core metrics,
 * opportunities, diagnostics, and Best Practices failures.
 *
 * Usage:
 *   node parse-lighthouse.js <lighthouse-report.json>
 *   node parse-lighthouse.js <lighthouse-report.json> --json
 */

const fs = require('fs');

const args = process.argv.slice(2);
const filePath = args.find(arg => !arg.startsWith('-'));
const outputJson = args.includes('--json');

function exitWithUsage() {
  console.error('Usage: node parse-lighthouse.js <lighthouse-report.json> [--json]');
  process.exit(1);
}

function readReport(path) {
  if (!path) exitWithUsage();

  if (!fs.existsSync(path)) {
    console.error(`File not found: ${path}`);
    process.exit(1);
  }

  let raw;
  try {
    raw = fs.readFileSync(path, 'utf-8');
  } catch (error) {
    console.error(`Unable to read file: ${path}`);
    console.error(error.message);
    process.exit(1);
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error(`Invalid Lighthouse JSON: ${error.message}`);
    process.exit(1);
  }
}

function scoreToPercent(category) {
  if (!category || typeof category.score !== 'number') return null;
  return Math.round(category.score * 100);
}

function getItemLocation(item) {
  return (
    item?.url ||
    item?.source ||
    item?.node?.snippet ||
    item?.node?.selector ||
    item?.description ||
    ''
  );
}

function buildSummary(data) {
  const warnings = [];
  const categories = data.categories || {};
  const audits = data.audits || {};

  if (!data.categories) warnings.push('Missing top-level field: categories');
  if (!data.audits) warnings.push('Missing top-level field: audits');
  if (!categories.performance) warnings.push('Missing category: performance');
  if (!categories['best-practices']) warnings.push('Missing category: best-practices');

  const coreMetricIds = [
    'first-contentful-paint',
    'largest-contentful-paint',
    'total-blocking-time',
    'speed-index',
    'cumulative-layout-shift',
  ];

  const metrics = {};
  coreMetricIds.forEach(id => {
    const audit = audits[id];
    if (!audit) {
      warnings.push(`Missing audit: ${id}`);
      metrics[id] = null;
      return;
    }

    metrics[id] = {
      title: audit.title || id,
      displayValue: audit.displayValue || null,
      numericValue: typeof audit.numericValue === 'number' ? audit.numericValue : null,
      numericUnit: audit.numericUnit || null,
      score: typeof audit.score === 'number' ? audit.score : null,
    };
  });

  const allAudits = Object.entries(audits).map(([id, audit]) => ({ id, ...audit }));

  const opportunities = allAudits
    .filter(audit => audit.details?.type === 'opportunity' && audit.score !== null && audit.score < 1)
    .map(audit => ({
      id: audit.id,
      title: audit.title || audit.id,
      description: audit.description || null,
      score: typeof audit.score === 'number' ? audit.score : null,
      overallSavingsMs: audit.details?.overallSavingsMs || 0,
      overallSavingsBytes: audit.details?.overallSavingsBytes || 0,
      items: (audit.details?.items || []).slice(0, 5).map(item => ({
        location: getItemLocation(item),
        url: item?.url || null,
        source: item?.source || null,
      })),
    }))
    .sort((a, b) => b.overallSavingsMs - a.overallSavingsMs);

  const diagnostics = allAudits
    .filter(audit => audit.details?.type === 'table' && audit.score !== null && audit.score < 1 && !audit.details?.overallSavingsMs)
    .map(audit => ({
      id: audit.id,
      title: audit.title || audit.id,
      description: audit.description || null,
      score: typeof audit.score === 'number' ? audit.score : null,
      items: (audit.details?.items || []).slice(0, 5).map(item => ({
        location: getItemLocation(item),
      })),
    }));

  const bpAuditRefs = categories['best-practices']?.auditRefs || [];
  const bestPracticesFailures = bpAuditRefs
    .map(ref => audits[ref.id] ? { id: ref.id, ...audits[ref.id] } : null)
    .filter(audit => audit && audit.score !== null && audit.score < 1)
    .map(audit => ({
      id: audit.id,
      title: audit.title || audit.id,
      description: audit.description || null,
      score: typeof audit.score === 'number' ? audit.score : null,
      items: (audit.details?.items || []).slice(0, 3).map(item => ({
        description: item?.description || null,
        source: item?.source || null,
        url: item?.url || null,
        location: getItemLocation(item),
      })),
    }));

  return {
    source: filePath,
    scores: {
      performance: scoreToPercent(categories.performance),
      bestPractices: scoreToPercent(categories['best-practices']),
    },
    metrics,
    opportunities,
    diagnostics,
    bestPracticesFailures,
    warnings,
  };
}

function printValue(value) {
  return value === null || value === undefined ? 'unavailable' : value;
}

function printText(summary) {
  console.log('=== SCORES ===');
  console.log(`Performance: ${printValue(summary.scores.performance)}`);
  console.log(`Best Practices: ${printValue(summary.scores.bestPractices)}`);

  console.log('\n=== CORE METRICS ===');
  Object.entries(summary.metrics).forEach(([id, metric]) => {
    if (!metric) {
      console.log(`${id}: unavailable`);
      return;
    }
    console.log(`${id}: ${printValue(metric.displayValue)} | score: ${printValue(metric.score)}`);
  });

  console.log('\n=== OPPORTUNITIES ===');
  if (summary.opportunities.length === 0) {
    console.log('(none)');
  } else {
    summary.opportunities.forEach(item => {
      console.log(`OPPORTUNITY: ${item.title} | savings: ${item.overallSavingsMs}ms`);
      item.items.forEach(detail => {
        if (detail.location) console.log(`  ${detail.location}`);
      });
    });
  }

  console.log('\n=== DIAGNOSTICS ===');
  if (summary.diagnostics.length === 0) {
    console.log('(none)');
  } else {
    summary.diagnostics.forEach(item => {
      console.log(`DIAGNOSTIC: ${item.title} | score: ${printValue(item.score)}`);
      item.items.forEach(detail => {
        if (detail.location) console.log(`  ${detail.location}`);
      });
    });
  }

  console.log('\n=== BEST PRACTICES FAILURES ===');
  if (summary.bestPracticesFailures.length === 0) {
    console.log('(none)');
  } else {
    summary.bestPracticesFailures.forEach(item => {
      console.log(`BP_FAIL: ${item.title}`);
      item.items.forEach(detail => {
        const line = detail.description || detail.source || detail.url || detail.location;
        if (line) console.log(`  ${line}`);
      });
    });
  }

  if (summary.warnings.length > 0) {
    console.log('\n=== WARNINGS ===');
    summary.warnings.forEach(warning => console.log(`WARN: ${warning}`));
  }
}

const report = readReport(filePath);
const summary = buildSummary(report);

if (outputJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  printText(summary);
}
