# The Invoice That Almost Got Paid
## InvoiceGuard - Mounika Tulasi

### 1. Problem in my own words

An accounts clerk needs to review supplier invoices before approving payment. Important information can be missing, incorrectly extracted, mathematically inconsistent, or duplicated.

InvoiceGuard is a demonstration web application that extracts invoice information and performs preliminary checks. It highlights issues that need human attention instead of treating every uploaded invoice as safe to pay.

**Important:** This is a prototype, not a production payment-approval system. A human clerk must verify the original document and make every payment decision.

### 2. Questions asked and answers

I asked the SmartDocs team:

1. Should the application support both digitally generated PDFs and scanned invoice images?
2. Should duplicate detection compare only previous uploads, or also existing payment history?
3. Which invoice fields and tax formats, including GST, should be validated?
4. Is using a third-party AI API acceptable if API keys are secured and only synthetic test data is used?
5. Should payment approval remain a human decision rather than happen automatically?

**Answers received:** No answers had been received when this README was prepared. These questions remain pending.

### 3. Assumptions made

- The application should accept digitally generated PDFs and scanned invoice images.
- Supported uploads are PDF, PNG and JPG/JPEG files up to 10 MB.
- Duplicate checks use invoice uploads saved in the current browser.
- Vendor name, invoice number, invoice date, due date, line items, subtotal, CGST, SGST and grand total are useful fields for preliminary review.
- Missing information and calculation mismatches should be flagged for human review.
- The application must not automatically approve invoices or silently correct extracted values.
- Synthetic and sample invoices must always be flagged as unsuitable for real payment or tax claims.
- The parser targets the invoice labels and formats used in the test documents. Other supplier formats may require additional parsing rules.

### 4. What I built

InvoiceGuard is a React application built with Vite.

Main capabilities:

- Upload PDF, PNG and JPG/JPEG invoice files.
- Extract embedded text from digital PDFs using PDF.js.
- Use Tesseract.js OCR for image uploads and PDF pages with little or no embedded text.
- Reconstruct PDF text into visual lines using page coordinates.
- Extract vendor, invoice number, invoice date, due date, line items and supported amount fields.
- Calculate line-item totals using quantity multiplied by unit price.
- Compare calculated line-item subtotal with the stated subtotal.
- Calculate the expected grand total from subtotal, CGST and SGST.
- Flag missing fields, inconsistent calculations and synthetic/demo documents.
- Check for duplicates in the current browser's saved upload history.
- Display extracted information and review reasons for human verification.

#### Technology

- React 19
- Vite 8
- JavaScript
- PDF.js (`pdfjs-dist`)
- Tesseract.js
- Tailwind CSS
- Lucide React

#### How extraction works

1. The application checks file type and the 10 MB size limit.
2. PDF.js attempts to read embedded PDF text.
3. If a PDF page contains fewer than 20 characters of embedded text, the page is rendered and passed to OCR.
4. Uploaded PNG/JPG images are prepared for OCR using grayscale conversion and contrast enhancement.
5. Tesseract.js performs English-language OCR.
6. Rule-based parsing extracts supported invoice fields.
7. Arithmetic and completeness checks generate review reasons.
8. Duplicate detection compares extracted vendor and invoice number with saved browser history.

The extraction pipeline uses OCR and rule-based parsing. It does not call an external generative AI API or use an LLM to interpret invoices.

#### Duplicate detection

Duplicate detection compares normalized vendor names and invoice numbers against previous uploads in the same browser.

- Same vendor, invoice number and amount: exact duplicate.
- Same vendor and invoice number but a different or unavailable amount: potential duplicate.
- Missing vendor or invoice number: duplicate status cannot be confirmed.

This is a local demonstration check, not a search of a council-wide supplier or payment database.

## How to run the application

Requirements: Node.js and npm.

Install dependencies: npm install

Start the development server: npm run dev

Create a production build: npm run build

Run lint: npm run lint

## How I checked it works

The verification log is available at: test-invoices/verification-log.md

Eight scenarios were recorded across five distinct synthetic invoices.

The scenarios include digital PDFs, image OCR, scanned-PDF OCR, incorrect line arithmetic, a missing invoice date and a missing grand total.

Run the automated checks from the project root:

```bash
node ./src/utils/testInvoiceParser.mjs
node ./src/utils/testDuplicateDetector.mjs
node ./src/utils/testSubtotalArithmetic.mjs
node ./src/utils/testActualPdfParser.mjs
```

The testActualPdfParser.mjs test checks a text fixture. It is not an end-to-end test of PDF.js extraction.

OCR tests exposed missed vendor names and line items in some scanned documents. These limitations are recorded in the verification log.

## Known limitations

- The application currently uses OCR and JavaScript rule-based parsing. It does not currently integrate an AI model for invoice extraction.
- OCR may miss or misread vendor names, invoice details, line items and GSTIN characters, especially in scanned documents.
- OCR currently uses English.
- Mixed PDF pages containing both embedded text and scanned regions may be only partially extracted.
- Parsing relies on expected labels and regular expressions; unfamiliar supplier layouts may not be recognized.
- Amount parsing expects two decimal places.
- Tax extraction currently looks specifically for CGST (9%) and SGST (9%).
- GSTIN format and authenticity are not independently validated.
- Duplicate history is stored in this browser localStorage only. It is not shared across users or browsers.
- An Express backend endpoint was added for a planned Gemini integration. The Gemini API authentication test failed, so AI extraction is not operational. There is no authentication, shared database or payment-system integration.
- Dashboard figures and recent invoice examples are static demonstration data.
- Browser storage is not suitable for confidential financial records.
- Extraction and arithmetic checks cannot establish that an invoice is genuine, legally compliant or payable.

This prototype must not be used to approve or pay real invoices. Human verification against original documents and relevant records is required.

## How I used AI tools

ChatGPT was used as a development assistant for debugging, code review, test planning, interpreting test results and documentation.

Ollama was explored, but no local model was available for integration during this implementation.

The application currently uses PDF.js, Tesseract.js and JavaScript rule-based parsing. A Gemini integration was attempted through an Express backend endpoint with an environment-based API key. However, Google returned an authentication error (401), including during an independent REST API test. Therefore, Gemini extraction could not be verified and is not part of the working extraction pipeline.

All invoices used in the verification log are synthetic demonstration documents.

## What I would do next with more time

- Integrate and evaluate an AI invoice extraction model.
- Test additional supplier invoice layouts and authorized real-world scan samples.
- Improve mixed digital and scanned PDF handling.
- Add automated tests for actual PDF extraction and OCR.
- Add secure backend storage, authentication and role-based access if required.
- Integrate with an authorized invoice or payment history for organization-wide duplicate checks.
- Add audit logging and a controlled human-review workflow.
- Conduct security, privacy and accessibility testing.

## Demo

Demo video: https://youtu.be/ynqcxIaWWL8

## Submission details

- Challenge: The Invoice That Almost Got Paid
- Project: InvoiceGuard
- Developer: Mounika Tulasi
- GitHub repository: https://github.com/Mounika-204/InvoiceGuard
- Demo video: https://youtu.be/ynqcxIaWWL8
- Verification: Eight scenarios across five distinct synthetic invoice records.
