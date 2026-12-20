import { PDFDocument, StandardFonts } from "pdf-lib";
import type { FileKind } from "@/lib/document-storage";

export type ConversionResult = {
  blob: Blob;
  name: string;
  kind: FileKind;
};

function baseName(name: string): string {
  return name.replace(/\.[^.]+$/, "");
}

function kindForExtension(extension: string): FileKind {
  if (extension === "docx") return "DOCX";
  if (extension === "xlsx") return "XLSX";
  if (["jpg", "jpeg"].includes(extension)) return "JPG";
  if (extension === "png") return "PNG";
  if (extension === "zip") return "ZIP";
  if (extension === "txt") return "TXT";
  return "PDF";
}

async function extractPdfText(blob: Blob): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(await blob.arrayBuffer()),
  });
  const document = await loadingTask.promise;
  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items
      .filter((item) => "str" in item)
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .trim();
    pages.push(text);
  }

  await loadingTask.destroy();
  return pages;
}

async function pdfToImage(blob: Blob, fileName: string): Promise<ConversionResult> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(await blob.arrayBuffer()),
  });
  const document = await loadingTask.promise;
  const page = await document.getPage(1);
  const viewport = page.getViewport({ scale: 1.5 });
  const canvas = window.document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not create an image preview.");

  await page.render({ canvas, canvasContext: context, viewport }).promise;
  const image = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error("Could not export the PDF page as an image."));
    }, "image/jpeg", 0.92);
  });
  canvas.width = 0;
  canvas.height = 0;
  await loadingTask.destroy();
  return { blob: image, name: `${baseName(fileName)}-page-1.jpg`, kind: "JPG" };
}

async function imageToPdf(blob: Blob, extension: string): Promise<Blob> {
  const bytes = await blob.arrayBuffer();
  const pdf = await PDFDocument.create();
  const image = blob.type === "image/png" || extension === "png"
    ? await pdf.embedPng(bytes)
    : await pdf.embedJpg(bytes);
  const pageSize = { width: 612, height: 792 };
  const scale = Math.min(pageSize.width / image.width, pageSize.height / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const page = pdf.addPage([pageSize.width, pageSize.height]);
  page.drawImage(image, {
    x: (pageSize.width - width) / 2,
    y: (pageSize.height - height) / 2,
    width,
    height,
  });
  const saved = await pdf.save();
  const output = new ArrayBuffer(saved.byteLength);
  new Uint8Array(output).set(saved);
  return new Blob([output], { type: "application/pdf" });
}

async function textToPdf(text: string): Promise<Blob> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontSize = 10;
  const lineHeight = 14;
  const margin = 48;
  const pageWidth = 612;
  const pageHeight = 792;
  const lines = text.split(/\r?\n/).flatMap((line) => {
    const wrapped: string[] = [];
    let remaining = line;
    while (font.widthOfTextAtSize(remaining, fontSize) > pageWidth - margin * 2) {
      let end = remaining.length;
      while (end > 1 && font.widthOfTextAtSize(remaining.slice(0, end), fontSize) > pageWidth - margin * 2) end -= 1;
      const breakAt = remaining.lastIndexOf(" ", end);
      const splitAt = breakAt > 0 ? breakAt : end;
      wrapped.push(remaining.slice(0, splitAt));
      remaining = remaining.slice(splitAt).trimStart();
    }
    wrapped.push(remaining);
    return wrapped;
  });

  let page = pdf.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;
  for (const line of lines) {
    if (y < margin) {
      page = pdf.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
    page.drawText(line, { x: margin, y, size: fontSize, font });
    y -= lineHeight;
  }
  const saved = await pdf.save();
  const output = new ArrayBuffer(saved.byteLength);
  new Uint8Array(output).set(saved);
  return new Blob([output], { type: "application/pdf" });
}

export async function convertDocument(blob: Blob, fileName: string, tool: string): Promise<ConversionResult> {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  const name = baseName(fileName);

  if (tool === "PDF to text" || tool === "PDF to Word") {
    if (extension !== "pdf") throw new Error(`${tool} needs a PDF file.`);
    const pages = await extractPdfText(blob);
    const text = pages.map((page, index) => `Page ${index + 1}\n${page}`).join("\n\n");
    if (tool === "PDF to text") {
      return { blob: new Blob([text], { type: "text/plain;charset=utf-8" }), name: `${name}.txt`, kind: "TXT" };
    }
    const { Document, Packer, Paragraph } = await import("docx");
    const document = new Document({
      sections: [{
        children: text.split(/\r?\n/).map((line) => new Paragraph({ text: line })),
      }],
    });
    return { blob: await Packer.toBlob(document), name: `${name}.docx`, kind: "DOCX" };
  }

  if (tool === "PDF to JPG") {
    if (extension !== "pdf") throw new Error("PDF to JPG needs a PDF file. The first page is exported as a PNG image.");
    return pdfToImage(blob, fileName);
  }

  if (tool === "JPG to PDF") {
    if (!["jpg", "jpeg", "png"].includes(extension)) throw new Error("JPG to PDF supports JPG and PNG images.");
    return { blob: await imageToPdf(blob, extension), name: `${name}.pdf`, kind: "PDF" };
  }

  if (tool === "DOCX to text") {
    if (extension !== "docx") throw new Error("DOCX to text needs a .docx file.");
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ arrayBuffer: await blob.arrayBuffer() });
    return { blob: new Blob([result.value], { type: "text/plain;charset=utf-8" }), name: `${name}.txt`, kind: "TXT" };
  }

  if (tool === "Text to PDF") {
    if (extension !== "txt") throw new Error("Choose a .txt file to create a PDF.");
    return { blob: await textToPdf(await blob.text()), name: `${name}.pdf`, kind: "PDF" };
  }

  throw new Error(`${tool} needs the SecureDocs processing backend, which is not connected yet. Try PDF to text, PDF to Word, PDF to JPG, JPG to PDF, DOCX to text, or Text to PDF.`);
}

export function getFileKind(name: string): FileKind {
  return kindForExtension(name.split(".").pop()?.toLowerCase() ?? "");
}
