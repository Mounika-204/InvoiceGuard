
import { useEffect, useState } from 'react'
import {
  LayoutDashboard, FileText, Upload, ShieldCheck,
  AlertTriangle, Settings, Search, Bell,
  ChevronDown, ArrowUpRight, Menu, X, CheckCircle2
} from 'lucide-react'
import { extractInvoiceText } from './utils/invoiceExtractor'
import { parseInvoiceText } from './utils/invoiceParser'
import { checkDuplicate } from './utils/duplicateDetector'

const invoices = [
  { id: 'INV-2026-001', vendor: 'ABC Technologies', date: '09 Dec 2026', amount: '\u20B945,000', status: 'Verified' },
  { id: 'INV-2026-002', vendor: 'Global Supplies Ltd', date: '08 Dec 2026', amount: '\u20B928,500', status: 'Needs Review' },
  { id: 'INV-2026-003', vendor: 'Metro Office Solutions', date: '08 Dec 2026', amount: '\u20B912,800', status: 'Duplicate' },
  { id: 'INV-2026-004', vendor: 'Digital Systems', date: '07 Dec 2026', amount: '\u20B965,000', status: 'Processing' },
]

const HISTORY_KEY = 'invoiceguard-upload-history'

function loadUploadHistory() {
  try {
    const saved = window.localStorage.getItem(HISTORY_KEY)
    const records = saved ? JSON.parse(saved) : []
    return Array.isArray(records) ? records : []
  } catch {
    return []
  }
}

function App() {
  const [active, setActive] = useState('Dashboard')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [file, setFile] = useState(null)

  // PDF extraction states
  const [processing, setProcessing] = useState(false)
  const [extractedResult, setExtractedResult] = useState(null)
  const [parsedInvoice, setParsedInvoice] = useState(null)
  const [uploadError, setUploadError] = useState('')

  // Duplicate detection and local upload history
  const [uploadHistory, setUploadHistory] = useState(loadUploadHistory)
  const [duplicateCheck, setDuplicateCheck] = useState(null)

  useEffect(() => {
    try {
      window.localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(uploadHistory)
      )
    } catch (error) {
      console.error('Unable to save upload history:', error)
    }
  }, [uploadHistory])

  const navigation = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'All Invoices', icon: FileText },
    { name: 'Upload Invoice', icon: Upload },
    { name: 'Verification', icon: ShieldCheck },
  ]

  const statusStyle = {
    Verified: 'bg-green-50 text-green-700',
    'Needs Review': 'bg-amber-50 text-amber-700',
    Duplicate: 'bg-red-50 text-red-700',
    'Potential Duplicate': 'bg-orange-50 text-orange-700',
    Processing: 'bg-blue-50 text-blue-700',
  }

  // Invoice upload, text extraction, OCR and duplicate detection
  async function handleUpload(event) {
    const selected = event.target.files?.[0]
    if (!selected) return

    setFile(selected)
    setExtractedResult(null)
    setParsedInvoice(null)
    setDuplicateCheck(null)
    setUploadError('')

    try {
      setProcessing(true)

      const result = await extractInvoiceText(selected)
      setExtractedResult(result)

      if (result.text?.trim()) {
        const parsed = parseInvoiceText(result.text)
        setParsedInvoice(parsed)

        const amount = parsed.totals?.grandTotal
        const duplicateResult = checkDuplicate(
          {
            vendor: parsed.vendor,
            invoiceNumber: parsed.invoiceNumber,
            amount,
          },
          uploadHistory
        )

        setDuplicateCheck(duplicateResult)

        let status = 'Needs Review'

        if (duplicateResult.status === 'duplicate') {
          status = 'Duplicate'
        } else if (duplicateResult.status === 'potential-duplicate') {
          status = 'Potential Duplicate'
        } else if (
          duplicateResult.status === 'unique' &&
          !parsed.reviewRequired &&
          parsed.reviewReasons?.length === 0
        ) {
          status = 'Needs Review'
        }

        const historyRecord = {
          id: `UPLOAD-${Date.now()}`,
          fileName: selected.name,
          vendor: parsed.vendor || 'Not detected',
          invoiceNumber: parsed.invoiceNumber || 'Not detected',
          date: parsed.invoiceDate || 'Not detected',
          amount: typeof amount === 'number' ? amount : null,
          status,
          duplicateStatus: duplicateResult.status,
          duplicateReason: duplicateResult.reason,
          uploadedAt: new Date().toISOString(),
        }

        setUploadHistory((previous) => [
          historyRecord,
          ...previous,
        ])
      }
    } catch (error) {
      console.error('Invoice extraction error:', error)

      setUploadError(
        error instanceof Error
          ? error.message
          : 'Unable to read this invoice. Please try another file.'
      )
    } finally {
      setProcessing(false)
      event.target.value = ''
    }
  }

  const formatAmount = (amount) => {
    if (typeof amount !== 'number' || !Number.isFinite(amount)) {
      return 'Not detected'
    }

    return `${String.fromCharCode(0x20B9)}${amount.toLocaleString('en-IN')}`
  }

  const duplicateNeedsReview =
    duplicateCheck && duplicateCheck.status !== 'unique'

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <aside className={`fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-slate-200 p-6 transition-transform lg:translate-x-0 ${mobileMenu ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 text-white p-2 rounded-xl">
              <FileText size={23} />
            </div>
            <div>
              <h1 className="font-bold text-lg">InvoiceGuard</h1>
              <p className="text-xs text-slate-500">AI Verification</p>
            </div>
          </div>
          <button className="lg:hidden" onClick={() => setMobileMenu(false)}>
            <X />
          </button>
        </div>

        <p className="text-xs font-semibold text-slate-400 uppercase mb-4">Workspace</p>
        <nav className="space-y-2">
          {navigation.map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.name}
                onClick={() => {
                  setActive(item.name)
                  setMobileMenu(false)
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${active === item.name ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                <Icon size={19} /> {item.name}
              </button>
            )
          })}
        </nav>

        <div className="absolute bottom-6 left-6 right-6">
          <div className="bg-blue-50 p-4 rounded-xl">
            <ShieldCheck className="text-blue-600 mb-2" />
            <p className="text-sm font-semibold">Secure verification</p>
            <p className="text-xs text-slate-500 mt-1">
              Review every invoice before payment approval.
            </p>
          </div>
          <button className="flex items-center gap-3 text-slate-500 text-sm mt-6 px-3">
            <Settings size={18} /> Settings
          </button>
        </div>
      </aside>

      {mobileMenu && (
        <div
          onClick={() => setMobileMenu(false)}
          className="fixed inset-0 bg-black/30 z-20 lg:hidden"
        />
      )}

      <main className="lg:ml-64">
        <header className="h-20 bg-white border-b border-slate-200 px-5 md:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button className="lg:hidden" onClick={() => setMobileMenu(true)}>
              <Menu />
            </button>
            <div>
              <h2 className="font-bold text-lg">{active}</h2>
              <p className="text-xs text-slate-500">Invoice management workspace</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button className="text-slate-500">
              <Search size={19} />
            </button>
            <button className="relative text-slate-500">
              <Bell size={20} />
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500" />
            </button>
            <div className="flex items-center gap-2 border-l pl-4 border-slate-200">
              <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                M
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold">Admin User</p>
                <p className="text-xs text-slate-500">Accounts Team</p>
              </div>
              <ChevronDown size={16} className="text-slate-400" />
            </div>
          </div>
        </header>

        <div className="p-5 md:p-8 max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold">Good morning!</h2>
              <p className="text-slate-500 text-sm mt-1">
                Here's your invoice verification overview.
              </p>
            </div>
            <button
              onClick={() => setActive('Upload Invoice')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold"
            >
              <Upload size={18} /> Upload Invoice
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
            {[
              { title: 'Total Invoices', value: '128', icon: FileText, color: 'blue', note: 'Static demonstration data' },
              { title: 'Verified', value: '96', icon: CheckCircle2, color: 'green', note: 'Static demonstration data' },
              { title: 'Needs Review', value: '24', icon: AlertTriangle, color: 'amber', note: 'Static demonstration data' },
              { title: 'Potential Duplicates', value: '8', icon: ShieldCheck, color: 'red', note: 'Static demonstration data' },
            ].map((card) => {
              const Icon = card.icon
              const colors = {
                blue: 'bg-blue-50 text-blue-600',
                green: 'bg-green-50 text-green-600',
                amber: 'bg-amber-50 text-amber-600',
                red: 'bg-red-50 text-red-600'
              }
              return (
                <div key={card.title} className="bg-white p-5 rounded-2xl border border-slate-200">
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-slate-500">{card.title}</p>
                    <div className={`p-2 rounded-lg ${colors[card.color]}`}>
                      <Icon size={20} />
                    </div>
                  </div>
                  <h3 className="text-3xl font-bold mt-4">{card.value}</h3>
                  <p className="text-xs text-slate-400 mt-2">{card.note}</p>
                </div>
              )
            })}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
            <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex justify-between items-center mb-5">
                <div>
                  <h3 className="font-bold">Invoice Upload</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Upload an invoice for extraction and verification.
                  </p>
                </div>
                <Upload className="text-blue-600" />
              </div>

              <label className="border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl p-8 flex flex-col items-center text-center cursor-pointer transition">
                <div className="bg-blue-50 text-blue-600 p-4 rounded-full mb-4">
                  <Upload size={25} />
                </div>
                <p className="font-semibold">Drop your invoice here or browse</p>
                <p className="text-xs text-slate-400 mt-2">
                  PDF, PNG or JPG {String.fromCharCode(0x00B7)} Maximum 10 MB
                </p>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  className="hidden"
                  onChange={handleUpload}
                  disabled={processing}
                />
              </label>

              {file && (
                <div className="mt-4 p-3 rounded-lg bg-blue-50 text-sm flex items-center gap-2">
                  <FileText size={18} className="text-blue-600" />
                  <span className="truncate flex-1">{file.name}</span>
                  <span className="text-blue-700 text-xs">
                    {processing ? 'Processing...' : 'Selected'}
                  </span>
                </div>
              )}

              {processing && (
                <div className="mt-4 p-4 rounded-xl bg-blue-50 text-blue-700 text-sm">
                  Extracting invoice text...
                </div>
              )}

              {uploadError && (
                <div className="mt-4 p-4 rounded-xl bg-red-50 text-red-700 text-sm">
                  {uploadError}
                </div>
              )}

              {extractedResult && (
                <div className="mt-4 p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="text-green-600" size={20} />
                    <h4 className="font-semibold">
                      Invoice text extraction completed
                    </h4>
                  </div>

                  <p className="text-sm text-slate-600 mb-2">
                    Pages detected: {extractedResult.pageCount}
                  </p>

                  {extractedResult.ocrUsed && (
                    <div className="p-3 rounded-lg bg-amber-50 text-amber-800 text-sm mb-3">
                      OCR was used to read this invoice. Recognition may contain
                      errors. Verify all extracted details against the original.
                    </div>
                  )}

                  {extractedResult.isScanned ? (
                    <div className="p-3 rounded-lg bg-amber-50 text-amber-800 text-sm">
                      No readable text could be extracted from this file.
                      Check its quality and try another copy if necessary.
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-green-700 mb-2">
                        Text extracted. Please verify the extracted content against the original invoice.
                      </p>

                      {duplicateCheck && duplicateCheck.status === 'unique' && (
                        <div className="mt-3 p-3 rounded-lg border border-green-200 bg-green-50 text-green-800 text-sm">
                          <p className="font-semibold">No matching invoice found in local upload history.</p>
                          <p className="text-xs mt-1">{duplicateCheck.reason}</p>
                        </div>
                      )}

                      {duplicateNeedsReview && (
                        <div className={`mt-3 p-4 rounded-lg border ${
                          duplicateCheck.status === 'duplicate'
                            ? 'border-red-200 bg-red-50 text-red-800'
                            : 'border-amber-200 bg-amber-50 text-amber-900'
                        }`}>
                          <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle size={19} />
                            <p className="font-semibold">
                              {duplicateCheck.status === 'duplicate'
                                ? 'Exact duplicate detected'
                                : duplicateCheck.status === 'potential-duplicate'
                                  ? 'Potential duplicate - human review required'
                                  : 'Duplicate status could not be confirmed'}
                            </p>
                          </div>
                          <p className="text-sm">{duplicateCheck.reason}</p>
                          {duplicateCheck.matchedInvoice && (
                            <p className="text-xs mt-2">
                              Matching upload: {duplicateCheck.matchedInvoice.id}
                              {' | '}
                              {duplicateCheck.matchedInvoice.fileName || 'Previous upload'}
                            </p>
                          )}
                        </div>
                      )}

                      {parsedInvoice && (
                        <div className="mt-5 space-y-4">
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-slate-800">
                              Extracted invoice details
                            </h4>

                            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                              (parsedInvoice.reviewRequired ||
                                parsedInvoice.reviewReasons?.length > 0 ||
                                duplicateNeedsReview)
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {(parsedInvoice.reviewRequired ||
                                parsedInvoice.reviewReasons?.length > 0 ||
                                duplicateNeedsReview)
                                ? 'Needs human review'
                                : 'Automated checks passed - human verification still required'}
                            </span>
                          </div>

                          {(parsedInvoice.reviewRequired ||
                            parsedInvoice.reviewReasons?.length > 0) ? (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                              <div className="flex items-center gap-2 mb-3">
                                <AlertTriangle className="text-amber-700" size={20} />
                                <h5 className="font-semibold text-amber-900">
                                  Human review required
                                </h5>
                              </div>

                              <p className="text-sm text-amber-800 mb-2">
                                Please check the following issues against the original invoice:
                              </p>

                              <ul className="list-disc pl-5 space-y-1 text-sm text-amber-900">
                                {(parsedInvoice.reviewReasons || []).map((reason, index) => (
                                  <li key={index}>{reason}</li>
                                ))}
                              </ul>

                              <p className="text-xs text-amber-800 mt-3">
                                No values have been automatically corrected.
                              </p>
                            </div>
                          ) : (
                            <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="text-green-700" size={20} />
                                <p className="font-semibold text-green-800 text-sm">
                                  Automated checks passed
                                </p>
                              </div>
                              <p className="text-xs text-green-800 mt-2">
                                No parsing or calculation issues were detected. Human verification
                                against the original invoice is still required.
                              </p>
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="bg-slate-50 rounded-lg p-3">
                              <p className="text-xs text-slate-500">Vendor</p>
                              <p className="font-semibold text-sm mt-1">
                                {parsedInvoice.vendor || 'Not detected'}
                              </p>
                            </div>

                            <div className="bg-slate-50 rounded-lg p-3">
                              <p className="text-xs text-slate-500">Invoice number</p>
                              <p className="font-semibold text-sm mt-1">
                                {parsedInvoice.invoiceNumber || 'Not detected'}
                              </p>
                            </div>

                            <div className="bg-slate-50 rounded-lg p-3">
                              <p className="text-xs text-slate-500">Invoice date</p>
                              <p className="font-semibold text-sm mt-1">
                                {parsedInvoice.invoiceDate || 'Not detected'}
                              </p>
                            </div>

                            <div className="bg-slate-50 rounded-lg p-3">
                              <p className="text-xs text-slate-500">Due date</p>
                              <p className="font-semibold text-sm mt-1">
                                {parsedInvoice.dueDate || 'Not detected'}
                              </p>
                            </div>
                          </div>

                          <div>
                            <h5 className="font-semibold text-sm mb-2">Line items</h5>

                            <div className="overflow-x-auto border border-slate-200 rounded-lg">
                              <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 text-slate-500">
                                  <tr>
                                    <th className="p-3">Description</th>
                                    <th className="p-3">Qty</th>
                                    <th className="p-3">Unit price</th>
                                    <th className="p-3">Line total</th>
                                    <th className="p-3">Check</th>
                                  </tr>
                                </thead>

                                <tbody>
                                  {parsedInvoice.lineItems.map((item, index) => (
                                    <tr key={index} className="border-t border-slate-100">
                                      <td className="p-3">{item.description}</td>
                                      <td className="p-3">{item.quantity}</td>
                                      <td className="p-3">
                                        {String.fromCharCode(0x20B9)}{item.unitPrice.toLocaleString('en-IN')}
                                      </td>
                                      <td className="p-3">
                                        {String.fromCharCode(0x20B9)}{item.lineTotal.toLocaleString('en-IN')}
                                      </td>
                                      <td className="p-3">
                                        {item.matchesCalculation ? (
                                          <span className="text-green-700">Match</span>
                                        ) : (
                                          <span className="text-red-700">Mismatch</span>
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>

                          <div>
                            <h5 className="font-semibold text-sm mb-2">Amount verification</h5>

                            <div className="bg-slate-50 rounded-lg p-3 space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-slate-600">Invoice subtotal</span>
                                <span>
                                  {formatAmount(parsedInvoice.totals.subtotal)}
                                </span>
                              </div>

                              <div className="flex justify-between">
                                <span className="text-slate-600">Calculated line-item subtotal</span>
                                <span>
                                  {formatAmount(parsedInvoice.totals.calculatedSubtotal)}
                                </span>
                              </div>

                              <p className={`text-xs font-semibold ${
                                parsedInvoice.totals.subtotalMatches === true
                                  ? 'text-green-700'
                                  : 'text-amber-700'
                              }`}>
                                {parsedInvoice.totals.subtotalMatches === true
                                  ? 'Line-item subtotal matches'
                                  : 'Line-item subtotal needs review'}
                              </p>

                              <div className="flex justify-between">
                                <span className="text-slate-600">CGST</span>
                                <span>{formatAmount(parsedInvoice.totals.cgst)}</span>
                              </div>

                              <div className="flex justify-between">
                                <span className="text-slate-600">SGST</span>
                                <span>{formatAmount(parsedInvoice.totals.sgst)}</span>
                              </div>

                              <div className="flex justify-between font-bold border-t border-slate-200 pt-2">
                                <span>Invoice grand total</span>
                                <span>{formatAmount(parsedInvoice.totals.grandTotal)}</span>
                              </div>

                              <div className="flex justify-between pt-1">
                                <span className="text-slate-600">Calculated total</span>
                                <span>{formatAmount(parsedInvoice.totals.calculatedGrandTotal)}</span>
                              </div>

                              <p className={`text-xs font-semibold ${
                                parsedInvoice.totals.totalMatches === true
                                  ? 'text-green-700'
                                  : 'text-amber-700'
                              }`}>
                                {parsedInvoice.totals.totalMatches === true
                                  ? 'Total calculation matches'
                                  : 'Total calculation needs review'}
                              </p>
                            </div>
                          </div>

                          <p className="text-xs text-amber-800 bg-amber-50 rounded-lg p-3">
                            Automated checks are preliminary only. Compare these values with
                            the original invoice. A human clerk must make every payment decision.
                          </p>
                        </div>
                      )}

                      <details className="mt-4">
                        <summary className="cursor-pointer text-sm font-medium text-blue-700">
                          View original extracted text
                        </summary>

                        <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words bg-slate-50 rounded-lg p-3 text-xs text-slate-700">
                          {extractedResult.text}
                        </pre>
                      </details>
                    </>
                  )}
                </div>
              )}

              <p className="text-xs text-slate-400 mt-4">
                Extracted text is unverified. A human must review invoice details before any payment decision.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h3 className="font-bold mb-5">Verification overview</h3>
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-500">Verified</span><b>75%</b>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full">
                    <div className="h-2 w-3/4 bg-green-500 rounded-full" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-500">Needs review</span><b>19%</b>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full">
                    <div className="h-2 w-[19%] bg-amber-500 rounded-full" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-500">Duplicates</span><b>6%</b>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full">
                    <div className="h-2 w-[6%] bg-red-500 rounded-full" />
                  </div>
                </div>
              </div>
              <div className="bg-amber-50 rounded-xl p-4 mt-8">
                <AlertTriangle className="text-amber-600 mb-2" size={20} />
                <p className="font-semibold text-sm">Human review required</p>
                <p className="text-xs text-slate-600 mt-1">
                  Potential duplicates and mismatched totals must be reviewed before payment.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden mb-8">
            <div className="p-6 flex items-center justify-between">
              <div>
                <h3 className="font-bold">Recent invoices</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Static demonstration records
                </p>
              </div>
              <button
                onClick={() => setActive('All Invoices')}
                className="text-blue-600 text-sm font-semibold flex items-center gap-1"
              >
                View all <ArrowUpRight size={16} />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-6 py-4">Invoice ID</th>
                    <th className="px-6 py-4">Vendor</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map(invoice => (
                    <tr key={invoice.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-semibold">{invoice.id}</td>
                      <td className="px-6 py-4">{invoice.vendor}</td>
                      <td className="px-6 py-4 text-slate-500">{invoice.date}</td>
                      <td className="px-6 py-4 font-semibold">{invoice.amount}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${statusStyle[invoice.status]}`}>
                          {invoice.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-6">
              <h3 className="font-bold">Your uploaded invoice history</h3>
              <p className="text-sm text-slate-500 mt-1">
                Records saved in this browser only. These are separate from demonstration records.
              </p>
            </div>

            {uploadHistory.length === 0 ? (
              <p className="px-6 pb-6 text-sm text-slate-500">
                No invoices uploaded in this browser yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <tr>
                      <th className="px-6 py-4">Upload ID</th>
                      <th className="px-6 py-4">Vendor</th>
                      <th className="px-6 py-4">Invoice number</th>
                      <th className="px-6 py-4">Amount</th>
                      <th className="px-6 py-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {uploadHistory.map((invoice) => (
                      <tr key={invoice.id} className="hover:bg-slate-50">
                        <td className="px-6 py-4 font-semibold">{invoice.id}</td>
                        <td className="px-6 py-4">{invoice.vendor}</td>
                        <td className="px-6 py-4">{invoice.invoiceNumber}</td>
                        <td className="px-6 py-4 font-semibold">
                          {formatAmount(invoice.amount)}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${statusStyle[invoice.status] || statusStyle['Needs Review']}`}>
                            {invoice.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-center text-xs text-slate-400 mt-8">
            InvoiceGuard AI {String.fromCharCode(0x00B7)} SmartDocs Challenge {String.fromCharCode(0x00B7)} Demonstration data only
          </p>
        </div>
      </main>
    </div>
  )
}

export default App
