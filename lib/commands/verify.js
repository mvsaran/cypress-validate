'use strict';

const { execa } = require('execa');
const { logger, createSpinner } = require('../utils/logger');
const { findProjectRoot } = require('../utils/config-finder');
const chalk = require('chalk');

module.exports = async function verifyCommand(opts) {
    logger.title('Cypress Validate — Verify');
    logger.divider();

    const projectRoot = findProjectRoot();

    const args = ['cypress', 'verify'];
    if (opts.force) args.push('--force');

    const spinner = createSpinner('Verifying Cypress installation...');
    spinner.start();

    try {
        const result = await execa('npx', args, {
            cwd: projectRoot,
            stdio: ['ignore', 'pipe', 'pipe'],
            reject: false,
        });

        if (result.exitCode === 0) {
            spinner.succeed(chalk.green('Cypress is installed and verified!'));
            logger.blank();
            const lines = result.stdout.split('\n').filter(Boolean);
            lines.forEach((line) => logger.info(line));
        } else {
            spinner.fail(chalk.red('Cypress verification failed'));
            logger.blank();
            logger.error(result.stderr || result.stdout || 'Unknown error');
            logger.warn('Try running: ' + chalk.cyan('npx cypress-validate install'));
            process.exit(1);
        }
    } catch (err) {
        spinner.fail('Could not run cypress verify');
        logger.error(err.message);
        logger.warn('Is Cypress installed? Run: ' + chalk.cyan('npx cypress-validate install'));
        process.exit(1);
    }
};
