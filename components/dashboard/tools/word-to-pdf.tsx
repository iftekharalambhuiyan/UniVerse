"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { Download, Eye, FileText, Printer, Upload } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Banner } from "@astryxdesign/core/Banner";
import { useToast } from "@astryxdesign/core/Toast";

type ParsedParagraph = {
  text: string;
  heading?: 1 | 2 | 3;
};

type PagePreset = "A4" | "Letter";

function parseDocxXml(xmlText: string): ParsedParagraph[] {
  const doc = new DOMParser().parseFromString(xmlText, "application/xml");
  const paragraphs = Array.from(doc.getElementsByTagName("w:p"));
  const out: ParsedParagraph[] = [];

  for (const p of paragraphs) {
    const texts = Array.from(p.getElementsByTagName("w:t"))
      .map((n) => n.textContent ?? "")
      .join("");
    const styleEl = p.getElementsByTagName("w:pStyle")[0];
    const styleVal = styleEl?.getAttribute("w:val") ?? "";
    let heading: 1 | 2 | 3 | undefined;
    if (/heading\s*1|^title$/i.test(styleVal)) heading = 1;
    else if (/heading\s*2|^subtitle$/i.test(styleVal)) heading = 2;
    else if (/heading\s*3/i.test(styleVal)) heading = 3;

    if (texts.trim() || out.length > 0) {
      out.push({ text: texts.trimEnd(), heading });
    }
  }
  return out;
}

function toParagraphs(raw: string): ParsedParagraph[] {
  return raw.split(/\r?\n/).map((line) => {
    const trimmed = line.trimEnd();
    if (trimmed.startsWith("### ")) return { text: trimmed.slice(4), heading: 3 };
    if (trimmed.startsWith("## ")) return { text: trimmed.slice(3), heading: 2 };
    if (trimmed.startsWith("# ")) return { text: trimmed.slice(2), heading: 1 };
    return { text: trimmed };
  });
}

function toWinAnsiSafe(input: string): { text: string; stripped: boolean } {
  let stripped = false;
  const cleaned = input.replace(/[^\x09\x0A\x0D\x20-\xFF]/g, () => {
    stripped = true;
    return "?";
  });
  return { text: cleaned, stripped };
}

export function WordToPdfTool() {
  const showToast = useToast();
  const [title, setTitle] = useState("Lab Report - UniVerse BD");
  const [content, setContent] = useState(
    "# Experiment Summary\nWrite or paste your document text here, or upload a .docx / .txt / .md file.\n\n## Key Findings\n- Client-side conversion keeps your assignments and notes private.\n- Headings prefixed with #, ##, or ### are formatted automatically.",
  );
  const [sourceName, setSourceName] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState<PagePreset>("A4");
  const [fontSize, setFontSize] = useState("11 pt");
  const [busy, setBusy] = useState(false);
  const [unicodeWarning, setUnicodeWarning] = useState(false);
  const [preview, setPreview] = useState<{
    url: string;
    fileName: string;
    pageCount: number;
    size: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (preview?.url) URL.revokeObjectURL(preview.url);
    };
  }, [preview?.url]);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setUnicodeWarning(false);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase();
      const baseTitle = file.name.replace(/\.[^.]+$/, "");
      if (ext === "docx") {
        const { unzipSync, strFromU8 } = await import("fflate");
        const bytes = new Uint8Array(await file.arrayBuffer());
        const entries = unzipSync(bytes);
        const xmlEntry = entries["word/document.xml"];
        if (!xmlEntry) {
          throw new Error("Could not find document content inside that .docx archive.");
        }
        const paragraphs = parseDocxXml(strFromU8(xmlEntry));
        const textLines = paragraphs.map((p) => {
          if (p.heading === 1) return `# ${p.text}`;
          if (p.heading === 2) return `## ${p.text}`;
          if (p.heading === 3) return `### ${p.text}`;
          return p.text;
        });
        setContent(textLines.join("\n"));
      } else {
        setContent(await file.text());
      }
      setTitle(baseTitle);
      setSourceName(file.name);
      showToast({ body: `Loaded "${file.name}" ready for PDF export.` });
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Could not read that file.",
      });
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const buildPdf = async (download: boolean) => {
    setBusy(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const pdfDoc = await PDFDocument.create();
      const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const dimensions: [number, number] =
        pageSize === "Letter" ? [612, 792] : [595.28, 841.89];
      const margin = 52;
      const maxWidth = dimensions[0] - margin * 2;
      const baseSize = Number.parseInt(fontSize, 10) || 11;

      let page = pdfDoc.addPage(dimensions);
      let y = dimensions[1] - margin;
      let anyStripped = false;

      const ensureSpace = (needed: number) => {
        if (y - needed < margin) {
          page = pdfDoc.addPage(dimensions);
          y = dimensions[1] - margin;
        }
      };

      const drawWrapped = (rawText: string, size: number, bold: boolean, extraGapAfter: number) => {
        const safe = toWinAnsiSafe(rawText);
        if (safe.stripped) anyStripped = true;
        const font = bold ? boldFont : regularFont;
        const lineHeight = size * 1.45;
        const words = safe.text.split(/\s+/).filter(Boolean);
        if (!words.length) {
          y -= lineHeight * 0.65;
          return;
        }

        let line = "";
        for (const word of words) {
          const candidate = line ? `${line} ${word}` : word;
          if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
            line = candidate;
          } else {
            if (line) {
              ensureSpace(lineHeight);
              page.drawText(line, { x: margin, y, size, font, color: rgb(0.08, 0.1, 0.14) });
              y -= lineHeight;
            }
            line = word;
          }
        }
        if (line) {
          ensureSpace(lineHeight);
          page.drawText(line, { x: margin, y, size, font, color: rgb(0.08, 0.1, 0.14) });
          y -= lineHeight;
        }
        y -= extraGapAfter;
      };

      if (title.trim()) {
        drawWrapped(title.trim(), baseSize + 8, true, 10);
      }
      for (const p of toParagraphs(content)) {
        const size =
          p.heading === 1
            ? baseSize + 5
            : p.heading === 2
              ? baseSize + 3
              : p.heading === 3
                ? baseSize + 1.5
                : baseSize;
        drawWrapped(p.text, size, Boolean(p.heading), p.heading ? 6 : 4);
      }

      setUnicodeWarning(anyStripped);
      const bytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      const fileName = `${(title.trim() || "document").replace(/[^\w.-]+/g, "_")}.pdf`;
      const url = URL.createObjectURL(blob);
      setPreview((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { url, fileName, pageCount: pdfDoc.getPageCount(), size: bytes.byteLength };
      });
      if (download) {
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.click();
        showToast({ body: "PDF generated and downloaded." });
      } else {
        showToast({ body: `Preview ready (${pdfDoc.getPageCount()} pages).` });
      }
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Failed to generate PDF.",
      });
    } finally {
      setBusy(false);
    }
  };

  const downloadPreview = () => {
    if (!preview) return;
    const a = document.createElement("a");
    a.href = preview.url;
    a.download = preview.fileName;
    a.click();
  };

  const printAsPdf = () => {
    const win = window.open("", "_blank", "width=820,height=960");
    if (!win) {
      showToast({ body: "Allow pop-ups to use Print / Save as PDF." });
      return;
    }
    const paragraphs = toParagraphs(content)
      .map((p) => {
        const esc = p.text
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        if (p.heading === 1) return `<h2>${esc}</h2>`;
        if (p.heading === 2) return `<h3>${esc}</h3>`;
        if (p.heading === 3) return `<h4>${esc}</h4>`;
        return p.text ? `<p>${esc}</p>` : "<br />";
      })
      .join("");
    const safeTitle = title.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    win.document.write(
      `<!doctype html><html><head><title>${safeTitle}</title><style>body{font-family:system-ui,-apple-system,sans-serif;max-width:720px;margin:40px auto;padding:0 24px;line-height:1.6;color:#0f172a}h1{font-size:24px;margin-bottom:18px}h2{font-size:19px;margin:20px 0 8px}h3{font-size:16px;margin:16px 0 6px}p{margin:0 0 10px}</style></head><body><h1>${safeTitle}</h1>${paragraphs}</body></html>`,
    );
    win.document.close();
    win.focus();
    win.print();
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <VStack gap={6}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border tool-glass p-5 text-center transition-colors hover:border-accent">
            <Upload className="size-5 text-accent" aria-hidden />
            <span className="text-[14px] font-medium text-primary">
              {sourceName ? `Loaded: ${sourceName} (click to replace)` : "Upload .docx, .txt, or .md file"}
            </span>
            <span className="text-[12px] text-secondary">
              Parsed locally in your browser — nothing leaves your device.
            </span>
            <input
              type="file"
              accept=".docx,.txt,.md,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
              onChange={handleFile}
              className="sr-only"
            />
          </label>

          <TextInput
            label="Document title"
            placeholder="Document title"
            value={title}
            onChange={setTitle}
          />

          <TextArea
            label="Document content"
            rows={12}
            value={content}
            onChange={setContent}
            placeholder="Paste text or upload a .docx file above..."
          />

          {unicodeWarning && (
            <Banner
              status="warning"
              title="Non-Latin characters replaced in direct PDF"
              description="For Bengali or custom Unicode scripts, click Print / Save as PDF on the right to preserve every glyph natively."
            />
          )}
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <h2 className="text-[17px] font-semibold text-primary">Export options</h2>
            <Badge label={`${wordCount} words`} variant="blue" />
          </HStack>

          <Selector
            label="Page size"
            options={["A4", "Letter"]}
            value={pageSize}
            onChange={(v) => setPageSize((v as PagePreset) || "A4")}
          />

          <Selector
            label="Body font size"
            options={["10 pt", "11 pt", "12 pt", "13 pt"]}
            value={fontSize}
            onChange={(v) => setFontSize(v ?? "11 pt")}
          />

          <VStack gap={2}>
            <Button
              label={busy ? "Converting…" : "Preview PDF"}
              variant="secondary"
              width="100%"
              isDisabled={busy || (!title.trim() && !content.trim())}
              icon={<Eye className="size-4" aria-hidden />}
              onClick={() => void buildPdf(false)}
            />
            <Button
              label={busy ? "Converting…" : "Download PDF"}
              variant="primary"
              width="100%"
              isDisabled={busy || (!title.trim() && !content.trim())}
              icon={<Download className="size-4" aria-hidden />}
              onClick={() => void buildPdf(true)}
            />
            <Button
              label="Print / Save as PDF"
              variant="secondary"
              width="100%"
              isDisabled={!title.trim() && !content.trim()}
              icon={<Printer className="size-4" aria-hidden />}
              onClick={printAsPdf}
            />
          </VStack>

          <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3 text-[12px] text-secondary">
            <FileText className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
            <span>
              Supports Word <code>.docx</code> paragraphs and headings as well as Markdown <code>#</code> headings.
            </span>
          </div>
        </VStack>
      </Card>
      </div>

      {preview && (
        <Card padding={5} width="100%">
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center">
              <HStack gap={2} vAlign="center">
                <h2 className="text-[17px] font-semibold text-primary">PDF Result Preview</h2>
                <Badge
                  label={`${preview.pageCount} ${preview.pageCount === 1 ? "page" : "pages"} · ${(preview.size / 1024).toFixed(1)} KB`}
                  variant="blue"
                />
              </HStack>
              <Button
                label="Download"
                variant="primary"
                size="sm"
                icon={<Download className="size-4" aria-hidden />}
                onClick={downloadPreview}
              />
            </HStack>
            <iframe
              src={preview.url}
              title={preview.fileName}
              className="h-[460px] w-full rounded-xl border border-border bg-white"
            />
          </VStack>
        </Card>
      )}
    </VStack>
  );
}
