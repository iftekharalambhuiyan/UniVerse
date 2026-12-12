import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { unzipSync, zipSync } from "fflate";

async function makePdf(pageCount: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([400, 600]);
    page.drawText(`Page ${i + 1}`, { x: 40, y: 540, size: 18 });
  }
  return new Uint8Array(await doc.save({ useObjectStreams: true }));
}

describe("PDF merge and split operations", () => {
  it("merges two PDFs preserving total page count", async () => {
    const a = await PDFDocument.load(await makePdf(2));
    const b = await PDFDocument.load(await makePdf(3));
    const merged = await PDFDocument.create();
    for (const src of [a, b]) {
      const copied = await merged.copyPages(src, src.getPageIndices());
      for (const p of copied) merged.addPage(p);
    }
    const out = await PDFDocument.load(await merged.save());
    assert.equal(out.getPageCount(), 5);
  });

  it("splits till a specific page and custom page ranges", async () => {
    const srcBytes = await makePdf(5);
    const src = await PDFDocument.load(srcBytes);

    // Till page 3 (0, 1, 2)
    const tillDoc = await PDFDocument.create();
    for (const p of await tillDoc.copyPages(src, [0, 1, 2])) tillDoc.addPage(p);
    assert.equal((await PDFDocument.load(await tillDoc.save())).getPageCount(), 3);

    // Range 1, 3, 5 (0, 2, 4)
    const rangeDoc = await PDFDocument.create();
    for (const p of await rangeDoc.copyPages(src, [0, 2, 4])) rangeDoc.addPage(p);
    assert.equal((await PDFDocument.load(await rangeDoc.save())).getPageCount(), 3);
  });

  it("splits every page and bundles them into a valid zip archive", async () => {
    const src = await PDFDocument.load(await makePdf(3));
    const entries: Record<string, Uint8Array> = {};
    for (let i = 0; i < src.getPageCount(); i++) {
      const single = await PDFDocument.create();
      const [page] = await single.copyPages(src, [i]);
      single.addPage(page);
      entries[`doc-page-${i + 1}.pdf`] = new Uint8Array(await single.save());
    }
    const zipped = zipSync(entries);
    const unzipped = unzipSync(zipped);
    assert.deepEqual(Object.keys(unzipped).sort(), [
      "doc-page-1.pdf",
      "doc-page-2.pdf",
      "doc-page-3.pdf",
    ]);
    for (const bytes of Object.values(unzipped)) {
      assert.equal((await PDFDocument.load(bytes)).getPageCount(), 1);
    }
  });
});
