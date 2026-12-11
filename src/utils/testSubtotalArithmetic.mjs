import { parseInvoiceText } from './invoiceParser.js'
import assert from 'node:assert/strict'

const sampleText = `
GODAVARI OFFICE MART
18 River Road, Rajahmundry, Andhra Pradesh 533101
GSTIN: 37ABCDE1234F1Z5
TAX INVOICE
Invoice Number: GM-2026-3091
Invoice Date: 11-12-2026
Due Date: 25-12-2026
Bill To: City Council Test Department
Description Quantity Unit Price Amount
Office Chairs 2 500.00 900.00
Desk Lamps 1 400.00 400.00
Subtotal: 1300.00
CGST (9%): 117.00
SGST (9%): 117.00
Grand Total: 1534.00
SYNTHETIC TEST INVOICE — NOT VALID FOR PAYMENT OR TAX CLAIM
`

const result = parseInvoiceText(sampleText)

console.log('Extracted line items:', result.lineItems)
console.log('Invoice subtotal:', result.totals.subtotal)
console.log('Calculated subtotal:', result.totals.calculatedSubtotal)
console.log('Subtotal matches:', result.totals.subtotalMatches)
console.log('Review reasons:', result.reviewReasons)

assert.equal(result.totals.subtotal, 1300)
assert.equal(result.totals.calculatedSubtotal, 1400)
assert.equal(result.totals.subtotalMatches, false)
assert.ok(result.lineItems.some(item => !item.matchesCalculation))
assert.ok(
  result.reviewReasons.includes(
    'One or more line-item calculations do not match.'
  )
)
assert.ok(
  result.reviewReasons.includes(
    'Line-item subtotal does not match the invoice subtotal.'
  )
)

console.log('SUBTOTAL ARITHMETIC REGRESSION TEST PASSED')
