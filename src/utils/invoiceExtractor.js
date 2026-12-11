import * as pdfjsLib from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { createWorker } from 'tesseract.js'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker

const MAX_FILE_SIZE = 10 * 1024 * 1024
const MAX_OCR_DIMENSION = 2400
const OCR_SCALE = 3

function isPdfFile(file) {
  return (
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')
  )
}

function isImageFile(file) {
  const name = file.name.toLowerCase()

  return (
    ['image/png', 'image/jpeg'].includes(file.type) ||
    /\.(png|jpe?g)$/.test(name)
  )
}

async function prepareImageForOcr(input) {
  const bitmap = await createImageBitmap(input)

  try {
    const largestDimension = Math.max(bitmap.width, bitmap.height)

    const scale = Math.min(
      OCR_SCALE,
      MAX_OCR_DIMENSION / largestDimension
    )

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)

    const context = canvas.getContext('2d', {
      willReadFrequently: true,
    })

    if (!context) {
      throw new Error('Unable to prepare the image for OCR.')
    }

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    const imageData = context.getImageData(
      0,
      0,
      canvas.width,
      canvas.height
    )

    const pixels = imageData.data
    const contrast = 1.35

    for (let i = 0; i < pixels.length; i += 4) {
      const gray =
        0.299 * pixels[i] +
        0.587 * pixels[i + 1] +
        0.114 * pixels[i + 2]

      const enhanced = Math.max(
        0,
        Math.min(255, (gray - 128) * contrast + 128)
      )

      pixels[i] = enhanced
      pixels[i + 1] = enhanced
      pixels[i + 2] = enhanced
    }

    context.putImageData(imageData, 0, 0)

    return canvas
  } finally {
    bitmap.close()
  }
}


// Rebuild PDF.js text items into visual lines using their page coordinates.
function groupPdfTextIntoLines(items) {
  const textItems = items
    .filter(item =>
      typeof item.str === 'string' &&
      item.str.trim() &&
      Array.isArray(item.transform)
    )
    .map(item => ({
      text: item.str.trim(),
      x: item.transform[4],
      y: item.transform[5],
    }))
    .sort((a, b) => {
      if (Math.abs(b.y - a.y) > 2.5) return b.y - a.y
      return a.x - b.x
    })

  const lines = []

  for (const item of textItems) {
    let line = lines.find(
      existing => Math.abs(existing.y - item.y) <= 2.5
    )

    if (!line) {
      line = { y: item.y, items: [] }
      lines.push(line)
    }

    line.items.push(item)
  }

  return lines
    .sort((a, b) => b.y - a.y)
    .map(line =>
      line.items
        .sort((a, b) => a.x - b.x)
        .map(item => item.text)
        .join(' ')
    )
    .join('\n')
}
export async function extractInvoiceText(file) {
  if (!(file instanceof File)) {
    throw new Error('Please select a valid invoice file.')
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('File size must be 10 MB or less.')
  }

  if (!isPdfFile(file) && !isImageFile(file)) {
    throw new Error('Please upload a PDF, PNG or JPG invoice.')
  }

  let ocrWorker = null
  let ocrUsed = false

  async function recognizeImage(input) {
    if (!ocrWorker) {
      ocrWorker = await createWorker('eng')
    }

    ocrUsed = true

    const enhancedImage = await prepareImageForOcr(input)
    const result = await ocrWorker.recognize(enhancedImage)

    return result.data.text || ''
  }

  try {
    if (isImageFile(file)) {
      const text = await recognizeImage(file)

      return {
        pageCount: 1,
        text: text.trim(),
        isScanned: !text.trim(),
        ocrUsed: true,
        sourceType: 'Image',
      }
    }

    const buffer = await file.arrayBuffer()

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
    })

    const pdf = await loadingTask.promise
    const pages = []

    try {
      for (
        let pageNumber = 1;
        pageNumber <= pdf.numPages;
        pageNumber++
      ) {
        const page = await pdf.getPage(pageNumber)
        const content = await page.getTextContent()

        const embeddedText = groupPdfTextIntoLines(content.items).trim()

        // Keep usable digital text.
        // OCR pages with little or no embedded text.
        if (embeddedText.length >= 20) {
          pages.push(embeddedText)
          continue
        }

        const viewport = page.getViewport({ scale: 2 })
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')

        if (!context) {
          throw new Error('Unable to prepare a PDF page for OCR.')
        }

        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)

        await page.render({
          canvasContext: context,
          viewport,
        }).promise

        const recognizedText = await recognizeImage(canvas)
        pages.push(recognizedText.trim())

        canvas.width = 0
        canvas.height = 0
      }
    } finally {
      await loadingTask.destroy()
    }

    const text = pages.join('\n\n').trim()

    return {
      pageCount: pages.length,
      text,
      isScanned: !text,
      ocrUsed,
      sourceType: 'PDF',
    }
  } finally {
    if (ocrWorker) {
      await ocrWorker.terminate()
    }
  }
}
