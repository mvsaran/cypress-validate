'use strict';

const { execa } = require('execa');
const chalk = require('chalk');
const fs = require('fs-extra');
const path = require('path');
const { logger } = require('../utils/logger');
const { findProjectRoot, lastRunResultsPath } = require('../utils/config-finder');

/**
 * Build the cypress run argument list from CLI options
 */
function buildArgs(opts) {
    const args = ['run'];

    if (opts.spec) args.push('--spec', opts.spec);
    if (opts.browser) args.push('--browser', opts.browser);
    if (opts.headed) args.push('--headed');
    if (opts.grep) args.push('--env', `grep=${opts.grep}`);
    if (opts.config) args.push('--config', opts.config);
    if (opts.env) args.push('--env', opts.env);
    if (opts.port) args.push('--port', opts.port);
    if (opts.record) args.push('--record');
    if (opts.key) args.push('--key', opts.key);
    if (opts.tag) args.push('--tag', opts.tag);
    if (opts.forbidOnly) args.push('--config', 'forbidOnly=true');

    // Reporter
    if (opts.reporter && opts.reporter !== 'spec') {
        args.push('--reporter', opts.reporter);
        if (opts.reporter === 'mochawesome') {
            args.push('--reporter-options',
                'reportDir=cypress/reports,overwrite=false,html=true,json=true');
        }
    }

    return args;
}

/**
 * Load specs that failed in the last run
 */
async function getLastFailedSpecs(projectRoot) {
    const resultsFile = lastRunResultsPath(projectRoot);
    if (!await fs.pathExists(resultsFile)) {
        logger.warn('No previous run results found. Running all tests.');
        return null;
    }
    const data = await fs.readJson(resultsFile);
    if (!data.failedSpecs || data.failedSpecs.length === 0) {
        logger.success('No failed specs from last run. Nothing to re-run!');
        process.exit(0);
    }
    logger.info(`Re-running ${data.failedSpecs.length} failed spec(s):`);
    data.failedSpecs.forEach((s) => logger.step(s));
    return data.failedSpecs.join(',');
}

/**
 * Save results summary for --last-failed support
 */
async function saveRunResults(projectRoot, exitCode, specPattern) {
    const resultsDir = path.join(projectRoot, '.cypress-validate');
    await fs.ensureDir(resultsDir);
    const resultsFile = lastRunResultsPath(projectRoot);

    // Try to parse mochawesome/junit JSON to extract failed specs
    const failedSpecs = exitCode !== 0 && specPattern ? [specPattern] : [];

    await fs.writeJson(resultsFile, {
        timestamp: new Date().toISOString(),
        exitCode,
        failedSpecs,
    }, { spaces: 2 });
}

module.exports = async function runCommand(opts) {
    const projectRoot = findProjectRoot();

    logger.title('Cypress Validate — Run');
    logger.divider();

    // Resolve --last-failed
    if (opts.lastFailed) {
        const failed = await getLastFailedSpecs(projectRoot);
        if (failed) opts.spec = failed;
    }

    // Build args
    const args = buildArgs(opts);

    // Handle retry
    const retryCount = parseInt(opts.retry || '0', 10);
    if (retryCount > 0) {
        args.push('--config', `retries=${retryCount}`);
    }

    // Show summary before running
    logger.step(`Browser:  ${chalk.cyan(opts.browser || 'electron')}`);
    if (opts.spec) logger.step(`Spec:     ${chalk.cyan(opts.spec)}`);
    if (opts.grep) logger.step(`Grep:     ${chalk.cyan(opts.grep)}`);
    if (opts.headed) logger.step(`Mode:     ${chalk.cyan('headed')}`);
    else logger.step(`Mode:     ${chalk.cyan('headless (default)')}`);
    if (retryCount) logger.step(`Retries:  ${chalk.cyan(retryCount)}`);
    logger.divider();
    logger.blank();

    // Resolve cypress binary
    const cypressBin = path.join(projectRoot, 'node_modules', '.bin', 'cypress');

    try {
        const proc = execa(cypressBin, args, {
            cwd: projectRoot,
            stdio: 'inherit',
            env: {
                ...process.env,
                CYPRESS_RECORD_KEY: opts.key || process.env.CYPRESS_RECORD_KEY,
            },
        });

        const result = await proc;
        await saveRunResults(projectRoot, result.exitCode, opts.spec);
        logger.blank();
        logger.success(chalk.green('All tests passed!'));
        process.exit(0);
    } catch (err) {
        await saveRunResults(projectRoot, err.exitCode || 1, opts.spec);
        logger.blank();
        if (err.exitCode !== undefined) {
            logger.error(`Tests completed with exit code ${err.exitCode}`);
            logger.info('Run ' + chalk.cyan('cypress-validate show-report') + ' to view the HTML report.');
        } else {
            logger.error('Failed to run Cypress: ' + err.message);
            logger.warn('Make sure Cypress is installed: ' + chalk.cyan('npx cypress-validate install'));
        }
        process.exit(err.exitCode || 1);
    }
};
