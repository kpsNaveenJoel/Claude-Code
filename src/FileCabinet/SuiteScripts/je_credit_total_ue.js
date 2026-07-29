/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 *
 * Journal Entry - Credit Total (beforeSubmit)
 * -------------------------------------------
 * Sums every credit amount on the Journal Entry line sublist and writes the
 * result to the body field `custbody_je_total_amount`.
 *
 * Fires on Create, Edit and Copy, which also covers records created or updated
 * through CSV import, SOAP/REST web services and other integrations (they run
 * with the CREATE / EDIT context types).
 *
 * Blank, null, undefined or non-numeric credit values are treated as zero, and
 * the final total is stored as a number rounded to currency (2-decimal)
 * precision. The routine reads sublist values in place, so it scales to Journal
 * Entries with up to ~10,000 lines without extra record loads.
 */
define(['N/log'], function (log) {

    var SUBLIST_ID = 'line';
    var CREDIT_FIELD_ID = 'credit';
    var TOTAL_BODY_FIELD_ID = 'custbody_je_total_amount';
    var CURRENCY_SCALE = 2;

    /**
     * Coerce a raw sublist value into a finite number, defaulting to zero for
     * blank, null, undefined or non-numeric input.
     *
     * @param {*} rawValue - value read from the credit column
     * @returns {number} a finite credit amount (0 when the value is not usable)
     */
    function toCreditAmount(rawValue) {
        if (rawValue === null || rawValue === undefined || rawValue === '') {
            return 0;
        }

        // Sublist values may arrive as strings (e.g. via web services / import).
        var amount = typeof rawValue === 'number' ? rawValue : parseFloat(rawValue);

        return isFinite(amount) ? amount : 0;
    }

    /**
     * Round to currency precision while avoiding binary floating-point drift.
     *
     * @param {number} value - the raw accumulated total
     * @returns {number} value rounded to CURRENCY_SCALE decimal places
     */
    function roundToCurrency(value) {
        var factor = Math.pow(10, CURRENCY_SCALE);
        // Nudge by EPSILON so values like 1.005 round up predictably.
        return Math.round((value + Number.EPSILON) * factor) / factor;
    }

    /**
     * beforeSubmit entry point.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - the record being submitted
     * @param {string} scriptContext.type - the trigger type (create/edit/copy/...)
     */
    function beforeSubmit(scriptContext) {
        var context = scriptContext.UserEventType;

        // Only recalculate for the events that can change the lines.
        if (scriptContext.type !== context.CREATE &&
            scriptContext.type !== context.EDIT &&
            scriptContext.type !== context.COPY) {
            return;
        }

        var record = scriptContext.newRecord;
        var lineCount = record.getLineCount({ sublistId: SUBLIST_ID });
        var total = 0;

        for (var i = 0; i < lineCount; i++) {
            var rawCredit = record.getSublistValue({
                sublistId: SUBLIST_ID,
                fieldId: CREDIT_FIELD_ID,
                line: i
            });

            total += toCreditAmount(rawCredit);
        }

        total = roundToCurrency(total);

        record.setValue({
            fieldId: TOTAL_BODY_FIELD_ID,
            value: total,
            ignoreFieldChange: true
        });

        log.debug({
            title: 'JE Credit Total',
            details: 'Summed ' + lineCount + ' line(s); ' +
                TOTAL_BODY_FIELD_ID + ' = ' + total
        });
    }

    return {
        beforeSubmit: beforeSubmit
    };
});
