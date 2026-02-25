'use strict';

const { execa } = require('execa');
const path = require('path');
const chalk = require('chalk');
const { logger } = require('../utils/logger');
const { findProjectRoot } = require('../utils/config-finder');

module.exports = async function recordCommand(opts) {
    logger.title('Cypress Validate — Record');
    logger.divider();

    const projectRoot = findProjectRoot();

    const recordKey = opts.key || process.env.CYPRESS_RECORD_KEY;
    if (!recordKey) {
        logger.error('No Cypress Cloud record key found!');
        logger.info('Provide it via:');
        logger.step(chalk.cyan('--key <CYPRESS_RECORD_KEY>'));
        logger.step('or set env var: ' + chalk.cyan('CYPRESS_RECORD_KEY=<key>'));
        logger.blank();
        logger.info('Sign up at: ' + chalk.cyan('https://cloud.cypress.io'));
        process.exit(1);
    }

    const args = ['run', '--record', '--key', recordKey];

    if (opts.spec) args.push('--spec', opts.spec);
    if (opts.browser) args.push('--browser', opts.browser);
    if (opts.tag) args.push('--tag', opts.tag);
    if (opts.group) args.push('--group', opts.group);
    if (opts.parallel) args.push('--parallel');
    if (opts.ciBuildId) args.push('--ci-build-id', opts.ciBuildId);

    logger.step(`Browser:  ${chalk.cyan(opts.browser || 'electron')}`);
    if (opts.spec) logger.step(`Spec:     ${chalk.cyan(opts.spec)}`);
    if (opts.group) logger.step(`Group:    ${chalk.cyan(opts.group)}`);
    if (opts.parallel) logger.step(`Parallel: ${chalk.cyan('enabled')}`);
    logger.step(`Key:      ${chalk.cyan('*'.repeat(Math.min(8, recordKey.length)) + '...')}`);
    logger.divider();
    logger.blank();

    const cypressBin = path.join(projectRoot, 'node_modules', '.bin', 'cypress');

    try {
        await execa(cypressBin, args, {
            cwd: projectRoot,
            stdio: 'inherit',
            env: {
                ...process.env,
                CYPRESS_RECORD_KEY: recordKey,
            },
        });
        logger.blank();
        logger.success('Run recorded successfully to Cypress Cloud!');
    } catch (err) {
        logger.blank();
        logger.error(`Recording exited with code ${err.exitCode || 1}`);
        logger.info('View your run at: ' + chalk.cyan('https://cloud.cypress.io'));
        process.exit(err.exitCode || 1);
    }
};
