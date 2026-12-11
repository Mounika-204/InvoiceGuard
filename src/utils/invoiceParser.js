
function extractAmount(text, label) {
  const regex = new RegExp(
    `${label}\\s*:?\\s*n?\\s*([\\d,]+\\.\\d{2})`,
    'i'
  )

  const match = text.match(regex)

  if (!match) return null

  return Number(match[1].replace(/,/g, ''))
}

function isValidVendorCandidate(candidate) {
  if (!candidate || candidate.length > 80) return false

  if (!/[A-Za-z]/.test(candidate)) return false

  if (/\d/.test(candidate)) return false

  if (
    /\b(tax invoice|invoice|sample document|not valid|payment|gstin|bill to|ship to)\b/i.test(candidate)
  ) {
    return false
  }

  return true
}

function extractVendor(text) {
  const textLines = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)

  const isAddressLine = line =>
    /^\d{1,6}\s+.+\b(street|st|road|rd|avenue|ave|lane|ln|highway|hwy)\b/i.test(line)

  // First attempt: vendor on its own line before the address.
  for (let i = 0; i < textLines.length - 1; i++) {
    const candidate = textLines[i]
    const nextLine = textLines[i + 1]

    if (
      isValidVendorCandidate(candidate) &&
      isAddressLine(nextLine)
    ) {
      return candidate
    }
  }

  // Second attempt: handle PDF/OCR text flattened into one line.
  const addressRegex =
    /\b\d{1,6}\s+[A-Za-z0-9.'ï¿½\- ]{2,100}?\b(?:street|st|road|rd|avenue|ave|lane|ln|highway|hwy)\b/i

  const addressMatch = addressRegex.exec(text)

  if (!addressMatch) return null

  const prefix = text.slice(0, addressMatch.index)

  // Remove invoice headings and disclaimer text before the vendor name.
  const cleanedPrefix = prefix.replace(
    /^.*(?:not valid for payment or tax claim|not valid for payment|tax invoice)\s*/i,
    ''
  )

  const candidate = cleanedPrefix
    .split(/[ï¿½|]/)
    .pop()
    ?.trim()
    .replace(/^[\s:ï¿½ï¿½-]+|[\s:ï¿½ï¿½-]+$/g, '')

  if (isValidVendorCandidate(candidate)) {
    return candidate
  }

  return null
}

export function parseInvoiceText(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('No invoice text available to parse.')
  }

  const normalizedText = text.replace(/\s+/g, ' ').trim()
  const reviewReasons = []

  const invoiceNumber =
    normalizedText.match(/Invoice Number:\s*([A-Z0-9-]+)/i)?.[1] || null

  const invoiceDate =
  normalizedText.match(/Invoice Date:\s*(\d{1,2}-(?:[A-Za-z]{3}|\d{1,2})-\d{4})/i)?.[1] || null

const dueDate =
  normalizedText.match(/Due Date:\s*(\d{1,2}-(?:[A-Za-z]{3}|\d{1,2})-\d{4})/i)?.[1] || null

  const vendor = extractVendor(text)

  const subtotal = extractAmount(normalizedText, 'Subtotal')
  const cgst = extractAmount(normalizedText, 'CGST\\s*\\(9%\\)')
  const sgst = extractAmount(normalizedText, 'SGST\\s*\\(9%\\)')
  const grandTotal = extractAmount(normalizedText, 'Grand Total')

 const itemSectionMatch = normalizedText.match(
  /Description\s+(?:Qty|Quantity)\s+Unit\s+Price\s+(?:Line\s+Total|Amount)([\s\S]*?)\s+Subtotal\b/i
)

  const itemSection = itemSectionMatch?.[1] || ''

  const lineItemRegex =
    /(.+?)\s+(\d+)\s+(?:n\s*)?([\d,]+\.\d{2})\s+(?:n\s*)?([\d,]+\.\d{2})(?=\s|$)/g

  const lineItems = []
  let itemMatch

  while ((itemMatch = lineItemRegex.exec(itemSection)) !== null) {
    const description = itemMatch[1].trim()
    const quantity = Number(itemMatch[2])
    const unitPrice = Number(itemMatch[3].replace(/,/g, ''))
    const lineTotal = Number(itemMatch[4].replace(/,/g, ''))

    lineItems.push({
      description,
      quantity,
      unitPrice,
      lineTotal,
      calculatedTotal: quantity * unitPrice,
      matchesCalculation:
        Math.abs(quantity * unitPrice - lineTotal) < 0.01,
    })
  }

  const calculatedSubtotal =
    lineItems.length > 0
      ? lineItems.reduce((sum, item) => sum + item.calculatedTotal, 0)
      : null

  const subtotalMatches =
    calculatedSubtotal !== null && subtotal !== null
      ? Math.abs(calculatedSubtotal - subtotal) < 0.01
      : null

  const calculatedGrandTotal =
    subtotal !== null && cgst !== null && sgst !== null
      ? subtotal + cgst + sgst
      : null

  const totalMatches =
    calculatedGrandTotal !== null && grandTotal !== null
      ? Math.abs(calculatedGrandTotal - grandTotal) < 0.01
      : null

  // A demo/sample document must never be treated as payment-ready.
  const isDemoDocument =
    /\b(demo|sample|synthetic)\b.{0,100}\b(invoice|document|test)\b|\b(invoice|document|test)\b.{0,100}\b(demo|sample|synthetic)\b|\bcreated only for software testing\b|\bnot valid for payment\b|\bnot valid for tax claim\b/i.test(normalizedText)

  if (!vendor) {
    reviewReasons.push('Vendor name could not be reliably detected.')
  }

  if (isDemoDocument) {
    reviewReasons.push(
      'This document is marked as a demo/sample and is not valid for payment or tax claims.'
    )
  }

  if (!invoiceNumber) {
    reviewReasons.push('Invoice number could not be detected.')
  }

  if (!invoiceDate) {
    reviewReasons.push('Invoice date could not be detected.')
  }

  if (!dueDate) {
    reviewReasons.push('Due date could not be detected.')
  }

  if (lineItems.length === 0) {
    reviewReasons.push('No line items could be extracted.')
  }

  if (lineItems.some(item => !item.matchesCalculation)) {
    reviewReasons.push('One or more line-item calculations do not match.')
  }

  if (subtotal === null) {
    reviewReasons.push('Invoice subtotal could not be detected.')
  } else if (subtotalMatches !== true) {
    reviewReasons.push('Line-item subtotal does not match the invoice subtotal.')
  }

  if (cgst === null) {
    reviewReasons.push('CGST amount could not be detected.')
  }

  if (sgst === null) {
    reviewReasons.push('SGST amount could not be detected.')
  }

  if (grandTotal === null) {
    reviewReasons.push('Invoice grand total could not be detected.')
  } else if (totalMatches !== true) {
    reviewReasons.push('Calculated grand total does not match the invoice grand total.')
  }

  return {
    vendor,
    invoiceNumber,
    invoiceDate,
    dueDate,
    lineItems,
    totals: {
      subtotal,
      calculatedSubtotal,
      subtotalMatches,
      cgst,
      sgst,
      grandTotal,
      calculatedGrandTotal,
      totalMatches,
    },
    reviewReasons,
    reviewRequired: reviewReasons.length > 0,
  }
}
