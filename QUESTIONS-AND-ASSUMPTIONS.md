# Questions & Assumptions
## The Invoice That Almost Got Paid
Developer: Mounika Tulasi

## 1. Questions asked to the council

On December 9, 2026, I submitted these clarification questions to the SmartDocs team:

1. Should the tool support both digitally generated PDFs and scanned image-based invoices?
2. Should duplicate detection compare invoices only against previously uploaded documents, or also against existing payment history?
3. Which invoice fields and tax formats, such as GST, should be validated?
4. Is using a third-party AI API acceptable if API keys are secured and test documents contain synthetic data?
5. Should invoice approval remain a human-reviewed decision rather than an automatic AI decision?

## 2. Answers and pending clarifications

No complete answers to these five questions were available as of December 11, 2026.

The team replied: "Your last question is with the team. We will reply here."

The implementation therefore proceeds using the assumptions below.

## 3. Assumptions made

1. The prototype should accept digitally generated PDFs and common image formats. Scanned PDFs should use an OCR fallback.
2. Duplicate detection should compare an uploaded invoice against previously uploaded invoices available in the current browser. This is not a council-wide payment-history check.
3. Initial validation should cover vendor, invoice number, invoice date, due date, line items, subtotal, CGST, SGST and grand total.
4. The prototype uses synthetic invoices only. No third-party AI API has been integrated. Any future external AI integration must protect API keys and use appropriately authorized data.
5. The application should flag missing information, extraction uncertainty and arithmetic mismatches for human review. It must not automatically approve or pay invoices.
6. The current demonstration is intended for evaluation, not production use.

## 4. Implementation consequences

- PDF.js extracts embedded PDF text.
- Tesseract.js performs OCR on image inputs and scanned PDF pages when the embedded text is insufficient.
- JavaScript rules extract invoice fields and check arithmetic.
- Duplicate detection uses normalized vendor names and invoice numbers in browser-local upload history.
- Missing or inconsistent fields trigger human-review warnings.
- Some scanned invoice tests produced partial extraction. These failures are documented in the verification log.
- The current application does not integrate an AI model for invoice extraction. This is a gap against the challenge's stated AI objective and should be addressed in future work.

## 5. Important limitations

The prototype has no shared database, payment-system integration, organization-wide duplicate history, authentication or secure production storage.

OCR and arithmetic checks do not establish invoice authenticity, legal compliance or payment eligibility.

A human must verify every invoice against its original document and relevant financial records before any payment decision.
