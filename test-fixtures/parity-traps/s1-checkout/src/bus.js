const { EventEmitter } = require('events');

// Process-wide event bus. UI widgets and background listeners subscribe here.
module.exports = new EventEmitter();
