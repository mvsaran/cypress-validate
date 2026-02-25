'use strict';

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const open = require('open');
const { logger, createSpinner } = require('../utils/logger');
const { findProjectRoot } = require('../utils/config-finder');

/**
 * Recursively find HTML report files inside a directory
 */
async function findHtmlReports(dir) {
    const reports = [];
    if (!await fs.pathExists(dir)) return reports;
    const stat = await fs.stat(dir);
    if (stat.isFile() && dir.endsWith('.html')) return [dir];

    const walk = async (d) => {
        const entries = await fs.readdir(d, { withFileTypes: true });
        for (const entry of entries) {
            const full = path.join(d, entry.name);
            if (entry.isDirectory()) await walk(full);
            else if (entry.isFile() && entry.name.endsWith('.html')) reports.push(full);
        }
    };
    await walk(dir);
    return reports;
}

module.exports = async function showReportCommand(opts) {
    logger.title('Cypress Validate — Show Report');
    logger.divider();

    const projectRoot = findProjectRoot();
    const reportRoot = path.resolve(process.cwd(), opts.path || 'cypress/reports');

    // If --serve, start a local HTTP server
    if (opts.serve) {
        const port = opts.port || '9323';
        logger.step(`Serving report from: ${chalk.cyan(reportRoot)}`);
        logger.step(`Port: ${chalk.cyan(port)}`);
        logger.blank();
        try {
            const { execa } = require('execa');
            logger.info(`Open: ${chalk.cyan(`http://localhost:${port}`)}`);
            logger.blank();
            await execa('npx', ['serve', '-p', port, reportRoot], {
                cwd: projectRoot,
                stdio: 'inherit',
            });
        } catch (err) {
            if (err.exitCode !== undefined && err.exitCode !== 1) {
                logger.error(`Server exited: ${err.message}`);
                process.exit(1);
            }
        }
        return;
    }

    // Otherwise, locate the HTML report and open it
    const spinner = createSpinner('Looking for HTML report...');
    spinner.start();

    const reports = await findHtmlReports(reportRoot);

    if (reports.length === 0) {
        spinner.fail(chalk.red('No HTML report found'));
        logger.blank();
        logger.warn(`Searched in: ${chalk.cyan(reportRoot)}`);
        logger.info('Generate a report by running:');
        logger.step(chalk.cyan('npx cypress-validate run --reporter mochawesome'));
        process.exit(1);
    }

    // Sort by modification time — open the most recent
    const sorted = await Promise.all(
        reports.map(async (f) => ({ file: f, mtime: (await fs.stat(f)).mtimeMs }))
    );
    sorted.sort((a, b) => b.mtime - a.mtime);
    const reportFile = sorted[0].file;

    spinner.succeed(chalk.green(`Found: ${path.relative(process.cwd(), reportFile)}`));
    logger.blank();
    logger.step(`Opening: ${chalk.cyan(reportFile)}`);
    logger.blank();

    if (reports.length > 1) {
        logger.info(`${chalk.gray(`(${reports.length} reports found — opening the most recent)`)}`);
        logger.blank();
    }

    await open(reportFile);
    logger.success('Report opened in your default browser!');
    logger.blank();
};
