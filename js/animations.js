/* Timing helpers keep asynchronous animation flows easy to test and replace. */
(function (namespace) { 'use strict'; namespace.Animation = class Animation { static wait(milliseconds) { return new Promise((resolve) => window.setTimeout(resolve, milliseconds)); } }; }(window.DUELS = window.DUELS || {}));
