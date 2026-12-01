// Helpers of the kept checks of docs/reports/2026-12-01-pkp-lib-13672.md (stored-kind.js, way-round.js),
// moved from the retired U45 OJS9 walk. Requiring this file runs nothing.
const {sql} = require('../../../probe');

const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** The journal's id and its stored `enabledDoiTypes`. */
function journal(app) {
    const id = Number(sql(app, `select journal_id from journals where path = '${app.contextPath}'`));
    const types = sql(app, `select setting_value from journal_settings where journal_id = ${id} and setting_name = 'enabledDoiTypes'`);
    return {id, enabledDoiTypes: types};
}

module.exports = {flat, journal};
