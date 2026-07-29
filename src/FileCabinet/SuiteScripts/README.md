# Journal Entry — Credit Total (User Event Script)

`je_credit_total_ue.js` is a SuiteScript 2.1 **User Event Script** that sums the
credit column of every Journal Entry line and stores the result on a body field.

## Behaviour

| Requirement | Implementation |
| --- | --- |
| Entry point | `beforeSubmit` |
| Triggers | Create, Edit, Copy — also covers CSV import, web services and integrations, which run with the `CREATE` / `EDIT` context types |
| Source sublist | `line` |
| Source field | `credit` |
| Target field | `custbody_je_total_amount` |
| Invalid values | Blank / null / undefined / non-numeric credits are treated as `0` |
| Precision | Total is stored as a number rounded to 2-decimal currency precision |
| Scale | Reads sublist values in place (no extra record loads), so it handles Journal Entries with up to ~10,000 lines |

## Setup in NetSuite

1. **Create the body field** (if it does not already exist):
   - Type: *Currency* (or *Decimal Number*)
   - ID: `custbody_je_total_amount`
   - Applies To: *Journal Entry* (Transaction)
2. **Upload** `je_credit_total_ue.js` to the File Cabinet
   (e.g. `SuiteScripts/`).
3. **Create the Script record**: *Customization → Scripting → Scripts → New*,
   select the file, type *User Event Script*.
4. **Deploy** to the *Journal Entry* record type and set the status to
   *Released*.

The `beforeSubmit` timing guarantees the total is persisted in the same
database write as the record itself, with no additional save required.
