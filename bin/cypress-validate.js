#!/usr/bin/env node
'use strict';

const { Command } = require('commander');
const chalk = require('chalk');
const pkg = require('../package.json');

const program = new Command();

// ─── Banner ───────────────────────────────────────────────────────────────────
function printBanner() {
  console.log(chalk.cyan.bold('\n  ██████╗██╗   ██╗██████╗ ██████╗ ███████╗███████╗███████╗'));
  console.log(chalk.cyan.bold('  ██╔════╝╚██╗ ██╔╝██╔══██╗██╔══██╗██╔════╝██╔════╝██╔════╝'));
  console.log(chalk.cyan.bold('  ██║      ╚████╔╝ ██████╔╝██████╔╝█████╗  ███████╗███████╗'));
  console.log(chalk.cyan.bold('  ██║       ╚██╔╝  ██╔═══╝ ██╔══██╗██╔══╝  ╚════██║╚════██║'));
  console.log(chalk.cyan.bold('  ╚██████╗   ██║   ██║     ██║  ██║███████╗███████║███████║'));
  console.log(chalk.cyan.bold('   ╚═════╝   ╚═╝   ╚═╝     ╚═╝  ╚═╝╚══════╝╚══════╝╚══════╝'));
  console.log(chalk.gray(`\n  validate — Playwright-style CLI for Cypress  v${pkg.version}\n`));
}

// ─── Program setup ────────────────────────────────────────────────────────────
program
  .name('cypress-validate')
  .description(chalk.white('A Playwright-style CLI for Cypress projects'))
  .version(pkg.version, '-v, --version', 'Show version number')
  .addHelpText('before', () => {
    printBanner();
    return '';
  });

// ─── run ──────────────────────────────────────────────────────────────────────
program
  .command('run')
  .description('Run Cypress tests in headless mode (like npx playwright test)')
  .option('-s, --spec <pattern>',      'Spec file or glob pattern to run')
  .option('-b, --browser <name>',      'Browser to run tests in (chrome, firefox, edge, electron)', 'electron')
  .option('--headed',                  'Run in headed (visible) browser mode')
  .option('--headless',                'Run in headless mode (default)')
  .option('-g, --grep <pattern>',      'Only run tests matching the grep pattern')
  .option('-w, --workers <number>',    'Number of parallel test workers (requires Cypress Cloud)', '1')
  .option('--timeout <ms>',            'Default timeout in milliseconds', '30000')
  .option('--retry <count>',           'Number of times to retry a failing test', '0')
  .option('--reporter <name>',         'Reporter to use (mochawesome, spec, json, junit)', 'spec')
  .option('--record',                  'Record test results to Cypress Cloud')
  .option('--key <key>',               'Cypress Cloud record key (or set CYPRESS_RECORD_KEY env)')
  .option('--last-failed',             'Re-run only the specs that failed in the last run')
  .option('--forbid-only',             'Fail if test.only() is used anywhere in the suite')
  .option('--config <json>',           'Override cypress.config.js values (JSON string)')
  .option('--env <key=value>',         'Set environment variables (e.g. --env baseUrl=http://localhost)')
  .option('--tag <tags>',              'Associate tags with this run (Cypress Cloud)')
  .option('-p, --port <number>',       'Override default Cypress port')
  .action((opts) => {
    require('../lib/commands/run')(opts);
  });

// ─── open ─────────────────────────────────────────────────────────────────────
program
  .command('open')
  .description('Open Cypress interactive Test Runner (like npx playwright test --ui)')
  .option('-b, --browser <name>',      'Browser to open (chrome, firefox, edge, electron)')
  .option('-s, --spec <pattern>',      'Spec file to open directly')
  .option('--config <json>',           'Override cypress.config.js values (JSON string)')
  .option('--env <key=value>',         'Set environment variables')
  .option('-p, --port <number>',       'Override default Cypress port')
  .action((opts) => {
    require('../lib/commands/open')(opts);
  });

// ─── install ──────────────────────────────────────────────────────────────────
program
  .command('install')
  .description('Install Cypress in the current project (like npx playwright install)')
  .option('--force',                   'Force re-install even if Cypress is already installed')
  .option('--global',                  'Install Cypress globally')
  .option('--version <version>',       'Install a specific version of Cypress')
  .action((opts) => {
    require('../lib/commands/install')(opts);
  });

// ─── verify ───────────────────────────────────────────────────────────────────
program
  .command('verify')
  .description('Verify that Cypress is installed correctly')
  .option('--force',                   'Force re-verification')
  .action((opts) => {
    require('../lib/commands/verify')(opts);
  });

// ─── info ─────────────────────────────────────────────────────────────────────
program
  .command('info')
  .description('Print Cypress, system, and browser information')
  .action(() => {
    require('../lib/commands/info')();
  });

// ─── generate ─────────────────────────────────────────────────────────────────
program
  .command('generate')
  .description('Scaffold test files interactively (like npx playwright codegen)')
  .option('-n, --name <name>',         'Name for the generated file (without extension)')
  .option('-t, --type <type>',         'Type to generate: spec | fixture | command | page', 'spec')
  .option('-d, --dir <directory>',     'Target directory (defaults to Cypress convention)')
  .option('--url <url>',               'Base URL to include in the generated spec')
  .option('--typescript',              'Generate TypeScript (.cy.ts) files')
  .action((opts) => {
    require('../lib/commands/generate')(opts);
  });

// ─── screenshot ───────────────────────────────────────────────────────────────
program
  .command('screenshot')
  .description('Take a screenshot of a URL (like npx playwright screenshot)')
  .requiredOption('--url <url>',       'URL to screenshot')
  .option('-o, --output <path>',       'Output file path', 'cypress/screenshots/screenshot.png')
  .option('-b, --browser <name>',      'Browser to use', 'electron')
  .option('--full-page',               'Capture full-page screenshot')
  .option('--viewport <WxH>',          'Viewport size (e.g. 1280x720)', '1280x720')
  .action((opts) => {
    require('../lib/commands/screenshot')(opts);
  });

// ─── show-report ──────────────────────────────────────────────────────────────
program
  .command('show-report')
  .description('Open Cypress HTML test report in the browser (like npx playwright show-report)')
  .option('--path <path>',             'Path to the HTML report file or directory',     'cypress/reports')
  .option('--serve',                   'Serve the report on a local HTTP server')
  .option('--port <number>',           'Port for the local server (with --serve)',       '9323')
  .action((opts) => {
    require('../lib/commands/show-report')(opts);
  });

// ─── record ───────────────────────────────────────────────────────────────────
program
  .command('record')
  .description('Run tests and record results to Cypress Cloud')
  .option('-s, --spec <pattern>',      'Spec file or glob pattern')
  .option('-b, --browser <name>',      'Browser to run tests in', 'electron')
  .option('--key <key>',               'Cypress Cloud record key')
  .option('--tag <tags>',              'Tags for this run')
  .option('--group <name>',            'Group name for this run')
  .option('--parallel',                'Run tests in parallel on Cypress Cloud')
  .option('--ci-build-id <id>',        'CI build ID for grouping parallel runs')
  .action((opts) => {
    require('../lib/commands/record')(opts);
  });

// ─── Global error handler ─────────────────────────────────────────────────────
program.parseAsync(process.argv).catch((err) => {
  console.error(chalk.red('\n  ✖ Error: ') + err.message);
  process.exit(1);
});
