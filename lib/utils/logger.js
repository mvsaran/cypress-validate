'use strict';

const chalk = require('chalk');
const ora = require('ora');

/**
 * Creates a spinner instance with consistent styling
 */
function createSpinner(text) {
    return ora({
        text,
        color: 'cyan',
        spinner: 'dots',
    });
}

/**
 * Log helpers with consistent formatting
 */
const logger = {
    info: (msg) => console.log(chalk.cyan('  ℹ ') + msg),
    success: (msg) => console.log(chalk.green('  ✔ ') + msg),
    warn: (msg) => console.log(chalk.yellow('  ⚠ ') + msg),
    error: (msg) => console.log(chalk.red('  ✖ ') + msg),
    step: (msg) => console.log(chalk.blue('  → ') + msg),
    title: (msg) => console.log('\n' + chalk.bold.white('  ' + msg)),
    divider: () => console.log(chalk.gray('  ' + '─'.repeat(50))),
    blank: () => console.log(),
};

module.exports = { createSpinner, logger };
