
import { parseInvoiceText } from './invoiceParser.js'
import assert from 'node:assert/strict'

const sampleText = `
TAX INVOICE — DEMO SAMPLE DOCUMENT ONLY • NOT VALID FOR PAYMENT OR TAX CLAIM
DEMO OFFICE SUPPLIES
12 Market Street, Vijayawada, Andhra Pradesh 520001
GSTIN: 37ABCDE1234F1Z5
INVOICE
Invoice Number: DS-2026-1042
Invoice Date: 09-Dec-2026
Due Date: 23-Dec-2026
Payment Terms: Net 14
Bill To: City Council Accounts Department
Description Qty Unit Price Line Total
A4 Copy Paper (Box) 10 n 450.00 n 4,500.00
Printer Toner Cartridge 3 n 2,200.00 n 6,600.00
Office File Folders 20 n 35.00 n 700.00
Subtotal n 11,800.00
CGST (9%) n 1,062.00
SGST (9%) n 1,062.00
Grand Total n 13,924.00
`

// Test 1: Vendor detection when vendor and address share a line.
const flattenedText = sampleText.replace(/\r?\n/g, ' ')
const flattenedResult = parseInvoiceText(flattenedText)

assert.equal(flattenedResult.vendor, 'DEMO OFFICE SUPPLIES')

// Test 2: Vendor detection when vendor is on a separate line.
const separatedResult = parseInvoiceText(sampleText)

assert.equal(separatedResult.vendor, 'DEMO OFFICE SUPPLIES')

// Test 3: Invoice details.
assert.equal(separatedResult.invoiceNumber, 'DS-2026-1042')
assert.equal(separatedResult.invoiceDate, '09-Dec-2026')
assert.equal(separatedResult.dueDate, '23-Dec-2026')

// Test 4: Line items and calculations.
assert.equal(separatedResult.lineItems.length, 3)
assert.ok(separatedResult.lineItems.every(item => item.matchesCalculation))

// Test 5: Amount verification.
assert.equal(separatedResult.totals.subtotal, 11800)
assert.equal(separatedResult.totals.calculatedSubtotal, 11800)
assert.equal(separatedResult.totals.subtotalMatches, true)

assert.equal(separatedResult.totals.grandTotal, 13924)
assert.equal(separatedResult.totals.calculatedGrandTotal, 13924)
assert.equal(separatedResult.totals.totalMatches, true)

// Test 6: Demo disclaimer must require human review.
assert.equal(separatedResult.reviewRequired, true)
assert.ok(
  separatedResult.reviewReasons.some(reason =>
    reason.toLowerCase().includes('demo/sample')
  )
)

console.log('ALL INVOICE PARSER TESTS PASSED')
console.log('Vendor:', separatedResult.vendor)
console.log('Invoice number:', separatedResult.invoiceNumber)
console.log('Line items:', separatedResult.lineItems.length)
console.log('Subtotal:', separatedResult.totals.subtotal)
console.log('Grand total:', separatedResult.totals.grandTotal)
console.log('Review required:', separatedResult.reviewRequired)
console.log('Review reasons:', separatedResult.reviewReasons)
