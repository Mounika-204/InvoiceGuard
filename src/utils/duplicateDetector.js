
const INVALID_VALUES = new Set([
  '',
  'NOT DETECTED',
  'UNKNOWN',
  'N/A',
  'NULL',
  'UNAVAILABLE',
])

function normalize(value) {
  if (typeof value !== 'string') return ''

  const cleaned = value.trim().toUpperCase()

  if (INVALID_VALUES.has(cleaned)) return ''

  return cleaned.replace(/[^A-Z0-9]/g, '')
}

function validAmount(value) {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0
}

export function checkDuplicate(candidate, history = []) {
  const vendorKey = normalize(candidate?.vendor)
  const invoiceKey = normalize(candidate?.invoiceNumber)

  if (!vendorKey || !invoiceKey) {
    return {
      status: 'needs-review',
      matchedInvoice: null,
      reason: 'Vendor name or invoice number could not be reliably detected. Duplicate status cannot be confirmed.',
    }
  }

  const matches = history.filter((invoice) => {
    return (
      normalize(invoice.vendor) === vendorKey &&
      normalize(invoice.invoiceNumber) === invoiceKey
    )
  })

  if (matches.length === 0) {
    return {
      status: 'unique',
      matchedInvoice: null,
      reason: 'No matching vendor and invoice number found in local upload history.',
    }
  }

  const exactMatch = matches.find((invoice) => {
    return (
      validAmount(candidate.amount) &&
      validAmount(invoice.amount) &&
      candidate.amount === invoice.amount
    )
  })

  if (exactMatch) {
    return {
      status: 'duplicate',
      matchedInvoice: exactMatch,
      reason: 'Same vendor, invoice number, and amount found in local upload history.',
    }
  }

  return {
    status: 'potential-duplicate',
    matchedInvoice: matches[0],
    reason: 'Same vendor and invoice number found, but the amount differs or is unavailable. Human review required.',
  }
}
