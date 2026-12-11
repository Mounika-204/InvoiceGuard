
import { parseInvoiceText } from './invoiceParser.js'
import assert from 'node:assert/strict'

const sampleText = `
DEMO OFFICE SUPPLIES  12 Market Street, Vijayawada, Andhra Pradesh 520001 GSTIN: 37ABCDE1234F1Z5  INVOICE
Invoice Number:   DS-2026-1042
Invoice Date:   09-Dec-2026
Due Date:   23-Dec-2026
Payment Terms:   Net 14
Bill To:   City Council Accounts Department
Description   Qty   Unit Price   Line Total
A4 Copy Paper (Box)   10   n   450.00   n   4,500.00
Printer Toner Cartridge   3   n   2,200.00   n   6,600.00
Office File Folders   20   n   35.00   n   700.00
Subtotal   n   11,800.00
CGST (9%)   n   1,062.00
SGST (9%)   n   1,062.00
Grand Total   n   13,924.00
Notes: This is a synthetic test invoice created only for software testing.
`

// Simulate PDF.js returning the complete invoice as one continuous line.
const oneLineText = sampleText.replace(/\s+/g, ' ').trim()

const result = parseInvoiceText(oneLineText)

// Vendor and invoice number detection.
assert.equal(result.vendor, 'DEMO OFFICE SUPPLIES')
assert.equal(result.invoiceNumber, 'DS-2026-1042')

// Invoice structure.
assert.equal(result.lineItems.length, 3)
assert.ok(result.lineItems.every(item => item.matchesCalculation))

// Subtotal verification.
assert.equal(result.totals.subtotal, 11800)
assert.equal(result.totals.calculatedSubtotal, 11800)
assert.equal(result.totals.subtotalMatches, true)

// Grand total verification.
assert.equal(result.totals.grandTotal, 13924)
assert.equal(result.totals.calculatedGrandTotal, 13924)
assert.equal(result.totals.totalMatches, true)

// Missing vendor must not be reported.
assert.ok(
  !result.reviewReasons.includes(
    'Vendor name could not be reliably detected.'
  )
)

console.log('ONE-LINE PDF TEXT TEST PASSED')
console.log('Vendor:', result.vendor)
console.log('Invoice number:', result.invoiceNumber)
console.log('Line items:', result.lineItems.length)
console.log('Subtotal:', result.totals.subtotal)
console.log('Grand total:', result.totals.grandTotal)
console.log('Review reasons:', result.reviewReasons)
