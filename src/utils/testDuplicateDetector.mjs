
import assert from 'node:assert/strict'
import { checkDuplicate } from './duplicateDetector.js'

const history = [
  {
    id: 'UPLOAD-001',
    vendor: 'ABC Technologies',
    invoiceNumber: 'ABC-101',
    amount: 15000,
  },
]

const unique = checkDuplicate(
  {
    vendor: 'Different Vendor',
    invoiceNumber: 'INV-202',
    amount: 5000,
  },
  history
)

assert.equal(unique.status, 'unique')

const exactDuplicate = checkDuplicate(
  {
    vendor: 'abc technologies',
    invoiceNumber: 'ABC 101',
    amount: 15000,
  },
  history
)

assert.equal(exactDuplicate.status, 'duplicate')
assert.equal(exactDuplicate.matchedInvoice.id, 'UPLOAD-001')

const differentAmount = checkDuplicate(
  {
    vendor: 'ABC Technologies',
    invoiceNumber: 'ABC-101',
    amount: 18000,
  },
  history
)

assert.equal(differentAmount.status, 'potential-duplicate')

const missingVendor = checkDuplicate(
  {
    vendor: null,
    invoiceNumber: 'ABC-101',
    amount: 15000,
  },
  history
)

assert.equal(missingVendor.status, 'needs-review')

const missingNumber = checkDuplicate(
  {
    vendor: 'ABC Technologies',
    invoiceNumber: null,
    amount: 15000,
  },
  history
)

assert.equal(missingNumber.status, 'needs-review')

const missingAmount = checkDuplicate(
  {
    vendor: 'ABC Technologies',
    invoiceNumber: 'ABC-101',
    amount: null,
  },
  history
)

assert.equal(missingAmount.status, 'potential-duplicate')

console.log('All duplicate detector tests passed.')
