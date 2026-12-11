
## Test 1 - Digital PDF with numeric dates

- File: test-invoices/digital-invoice.pdf
- Type: Digitally generated PDF with embedded text
- Expected: Vendor, invoice number, numeric dates, 3 line items and totals extracted correctly.
- Actual: All expected fields and amounts matched.
- Calculation checks: All 3 line items matched; subtotal and grand total matched.
- Duplicate detection: Correctly identified a previous upload with the same vendor, invoice number and amount.
- Review safeguard: Correctly flagged the synthetic/demo invoice for human review.
- Verification method: Uploaded the PDF through the application and compared extracted values with the original invoice text.
- Result: PASS


## Test 2 - PNG image OCR

- File: test-invoices/scanned-invoice.png
- Type: PNG image uploaded through the application
- Expected: Vendor, invoice number, dates, 3 line items and totals extracted.
- Actual: Invoice number, both dates, subtotal, CGST, SGST and grand total were detected correctly.
- OCR errors: Vendor name was not detected; Printer Ink line item was missed; GSTIN was misread.
- Review safeguard: Application flagged the invoice for human review. Duplicate status could not be confirmed.
- Verification method: Compared the extracted text and displayed fields with the original synthetic invoice.
- Result: PARTIAL - OCR ran, but important fields were missed.


## Test 3 - High-resolution PNG OCR

- File: test-invoices/scanned-invoice-hd.png
- Type: 2400 x 3000 PNG image
- Expected: Vendor, invoice number, dates, 3 line items and totals extracted.
- Actual: Invoice number, both dates, Printer Ink, subtotal and grand total detected.
- OCR errors: Vendor name and Office Paper were missed; Office Files amount formatting was incorrect.
- Review safeguard: Application flagged the invoice for human review because the vendor and line-item subtotal could not be verified.
- Verification method: Compared extracted text and displayed fields with the original synthetic invoice; compared results with the 1400 x 1800 PNG test.
- Result: PARTIAL - higher resolution changed OCR recognition but did not produce complete extraction.


## Test 4 - Image-only scanned PDF OCR

- File: test-invoices/scanned-invoice.pdf
- Type: Image-only PDF created from a scanned invoice image.
- Expected: OCR should attempt to extract vendor, invoice number, dates, line items and totals.
- Actual: OCR ran successfully. Subtotal, CGST, SGST and grand total were detected.
- OCR errors: Vendor, invoice number, dates and all line items were not detected.
- Duplicate detection: Correctly left unconfirmed because identifying fields were missing.
- Review safeguard: Application flagged the invoice for human review and did not automatically correct values.
- Verification method: Uploaded the PDF through the application and compared extracted text and displayed fields with the original synthetic invoice.
- Result: PARTIAL - scanned-PDF OCR fallback works, but extraction accuracy is insufficient for automatic approval.


## Test 5 - Clean digital PDF with valid calculations

- File: test-invoices/invoice-2.pdf
- Type: Digitally generated PDF with embedded text.
- Expected: Vendor, invoice number, dates, all 3 line items and totals extracted correctly.
- Actual: All expected fields and amounts matched.
- Calculation checks: All 3 line-item calculations matched; calculated subtotal was INR 3,000 and grand total was INR 3,540.
- Duplicate detection: Correctly reported no matching invoice in local upload history.
- Review safeguard: Correctly flagged the synthetic invoice for human review.
- Verification method: Compared every extracted field and calculation with the original HTML invoice.
- Result: PASS - extraction and arithmetic checks matched.


## Test 6 - Incorrect line-item arithmetic

- File: test-invoices/invoice-3.pdf
- Type: Digitally generated PDF with embedded text.
- Expected: The application should detect that Office Chairs (2 x INR 500) has an incorrect stated line total of INR 900.
- Actual: Vendor, invoice number, dates and both line items were extracted correctly.
- Arithmetic check: Office Chairs mismatch detected (expected INR 1,000; stated INR 900).
- Subtotal check: Calculated line-item subtotal INR 1,400; invoice subtotal INR 1,300. Mismatch detected.
- Grand total: INR 1,534; calculation matched the stated grand total.
- Duplicate detection: The first upload was not a duplicate. Re-uploading the same invoice was correctly identified as an exact duplicate in local browser history.
- Review safeguard: Application displayed all relevant review warnings and did not automatically correct any values or approve payment.
- Issue found and fixed: The original parser calculated the line-item subtotal by adding stated line totals. It now calculates the subtotal using quantity multiplied by unit price.
- Verification method: Ran the parser regression test and uploaded the PDF again through the browser after the fix.
- Result: PASS - incorrect line arithmetic and subtotal mismatch detected; duplicate re-upload detected.


## Test 7 - Missing invoice date

- File: test-invoices/invoice-4.pdf
- Type: Digitally generated PDF with embedded text.
- Expected: The application should extract the available fields and flag the missing invoice date.
- Actual: Vendor, invoice number, due date, both line items and all amounts were extracted correctly.
- Missing field: Invoice date was shown as "Not detected".
- Calculation checks: Both line-item calculations matched; calculated subtotal was INR 3,000; invoice subtotal was INR 3,000; grand total was INR 3,540. All matched.
- Duplicate detection: No matching invoice was found in local upload history.
- Review safeguard: Application flagged the missing invoice date and synthetic/demo warning. No values were automatically corrected.
- Verification method: Uploaded the PDF through the application and compared the displayed fields with the original HTML invoice.
- Result: PASS - missing invoice date correctly detected; available fields and calculations matched.


## Test 8 - Missing invoice grand total

- File: test-invoices/invoice-5.pdf
- Type: Digitally generated PDF with embedded text.
- Expected: The application should extract available fields and flag the missing grand total.
- Actual: Vendor, invoice number, invoice date, due date, both line items, subtotal and tax amounts were extracted correctly.
- Arithmetic checks: Network Cables (10 x INR 150 = INR 1,500) and USB Hubs (4 x INR 250 = INR 1,000) matched. Calculated subtotal INR 2,500 matched the invoice subtotal.
- Missing field: Invoice grand total was shown as "Not detected".
- Total check: Calculated total was INR 2,950. The application flagged the missing invoice grand total for review.
- Duplicate detection: No matching invoice was found in local upload history.
- Review safeguard: Application flagged the missing grand total and synthetic/demo warning. No values were automatically corrected or approved.
- Verification method: Uploaded the PDF through the application and compared the extracted fields and calculations with the original HTML invoice.
- Result: PASS - missing grand total correctly detected; available fields and calculations matched.
