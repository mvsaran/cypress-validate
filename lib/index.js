'use strict';

/**
 * cypress-validate — Programmatic API
 * Allows using cypress-validate commands as a Node.js library.
 *
 * @example
 * const { run, open, info } = require('cypress-validate');
 * await run({ browser: 'chrome', headed: true });
 */
module.exports = {
    run: require('./commands/run'),
    open: require('./commands/open'),
    install: require('./commands/install'),
    verify: require('./commands/verify'),
    info: require('./commands/info'),
    generate: require('./commands/generate'),
    screenshot: require('./commands/screenshot'),
    showReport: require('./commands/show-report'),
    record: require('./commands/record'),
};
