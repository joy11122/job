import { PDFDocument, StandardFonts, rgb, PDFFont } from "pdf-lib";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  BorderStyle,
} from "docx";
import type { CvData } from "@/lib/models/JobSeekerProfile";

// Both generators take the same CvData shape produced by the CV builder
// form, so the PDF and DOCX downloads are always identical in content —
// only the file format differs.

const MARGIN = 50;
const PAGE_WIDTH = 595.28; // A4 in points
const PAGE_HEIGHT = 841.89;
const LINE_GAP = 4;

function splitLines(font: PDFFont, text: string, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const attempt = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(attempt, size) > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = attempt;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateCvPdf(data: CvData): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  let page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;
  const contentWidth = PAGE_WIDTH - MARGIN * 2;

  function ensureSpace(needed: number) {
    if (y - needed < MARGIN) {
      page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - MARGIN;
    }
  }

  function text(str: string, opts: { size?: number; font?: PDFFont; color?: [number, number, number]; gap?: number } = {}) {
    const size = opts.size ?? 10.5;
    const font = opts.font ?? regular;
    const color = opts.color ?? [0.1, 0.1, 0.1];
    const gap = opts.gap ?? LINE_GAP;
    if (!str) return;
    const lines = splitLines(font, str, size, contentWidth);
    for (const line of lines) {
      ensureSpace(size + gap);
      page.drawText(line, {
        x: MARGIN,
        y: y - size,
        size,
        font,
        color: rgb(color[0], color[1], color[2]),
      });
      y -= size + gap;
    }
  }

  function heading(str: string) {
    ensureSpace(24);
    y -= 6;
    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE_WIDTH - MARGIN, y },
      thickness: 0.75,
      color: rgb(0.75, 0.75, 0.75),
    });
    y -= 14;
    text(str.toUpperCase(), { size: 11, font: bold, color: [0.05, 0.05, 0.05], gap: 6 });
  }

  // --- Header ---
  text(data.full_name || "Untitled CV", { size: 20, font: bold, gap: 4 });
  const contactLine = [data.email, data.phone].filter(Boolean).join("   ·   ");
  if (contactLine) text(contactLine, { size: 10, color: [0.35, 0.35, 0.35] });

  if (data.summary) {
    heading("Summary");
    text(data.summary);
  }

  if (data.experience?.length) {
    heading("Experience");
    for (const exp of data.experience) {
      const titleLine = [exp.title, exp.company].filter(Boolean).join(" — ");
      const dateLine = [exp.start, exp.end].filter(Boolean).join(" – ");
      ensureSpace(14);
      text(titleLine, { size: 11, font: bold, gap: 2 });
      if (dateLine) text(dateLine, { size: 9.5, color: [0.45, 0.45, 0.45], gap: 2 });
      if (exp.description) text(exp.description, { gap: 10 });
      else y -= 6;
    }
  }

  if (data.education?.length) {
    heading("Education");
    for (const ed of data.education) {
      const line1 = [ed.degree, ed.school].filter(Boolean).join(" — ");
      const dateLine = [ed.start, ed.end].filter(Boolean).join(" – ");
      ensureSpace(14);
      text(line1, { size: 11, font: bold, gap: 2 });
      if (dateLine) text(dateLine, { size: 9.5, color: [0.45, 0.45, 0.45], gap: 8 });
      else y -= 6;
    }
  }

  if (data.skills) {
    heading("Skills");
    text(
      data.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .join("   ·   ")
    );
  }

  const bytes = await pdf.save();
  return Buffer.from(bytes);
}

export async function generateCvDocx(data: CvData): Promise<Buffer> {
  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      children: [new TextRun({ text: data.full_name || "Untitled CV", bold: true, size: 40 })],
      spacing: { after: 80 },
    })
  );

  const contactLine = [data.email, data.phone].filter(Boolean).join("   ·   ");
  if (contactLine) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: contactLine, size: 20, color: "595959" })],
        spacing: { after: 200 },
      })
    );
  }

  function sectionHeading(title: string) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF", space: 4 },
        },
        spacing: { before: 200, after: 120 },
        children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 22 })],
      })
    );
  }

  if (data.summary) {
    sectionHeading("Summary");
    children.push(new Paragraph({ children: [new TextRun({ text: data.summary, size: 21 })], spacing: { after: 120 } }));
  }

  if (data.experience?.length) {
    sectionHeading("Experience");
    for (const exp of data.experience) {
      const titleLine = [exp.title, exp.company].filter(Boolean).join(" — ");
      const dateLine = [exp.start, exp.end].filter(Boolean).join(" – ");
      children.push(
        new Paragraph({ children: [new TextRun({ text: titleLine, bold: true, size: 22 })], spacing: { before: 100 } })
      );
      if (dateLine) {
        children.push(
          new Paragraph({ children: [new TextRun({ text: dateLine, size: 19, color: "737373" })], spacing: { after: 60 } })
        );
      }
      if (exp.description) {
        children.push(new Paragraph({ children: [new TextRun({ text: exp.description, size: 21 })], spacing: { after: 120 } }));
      }
    }
  }

  if (data.education?.length) {
    sectionHeading("Education");
    for (const ed of data.education) {
      const line1 = [ed.degree, ed.school].filter(Boolean).join(" — ");
      const dateLine = [ed.start, ed.end].filter(Boolean).join(" – ");
      children.push(
        new Paragraph({ children: [new TextRun({ text: line1, bold: true, size: 22 })], spacing: { before: 100 } })
      );
      if (dateLine) {
        children.push(
          new Paragraph({ children: [new TextRun({ text: dateLine, size: 19, color: "737373" })], spacing: { after: 120 } })
        );
      }
    }
  }

  if (data.skills) {
    sectionHeading("Skills");
    const skillsLine = data.skills.split(",").map((s) => s.trim()).filter(Boolean).join("   ·   ");
    children.push(new Paragraph({ children: [new TextRun({ text: skillsLine, size: 21 })] }));
  }

  const doc = new Document({ sections: [{ children }] });
  const bytes = await Packer.toBuffer(doc);
  return Buffer.from(bytes);
}
