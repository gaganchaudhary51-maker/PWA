import { DiagnosticReport } from '../types/diagnostic';
import { DSD_FLAGSHIP_INFO } from '../data/diagnosticData';

/**
 * Escapes text characters for valid PDF 1.4 literal string output.
 * Also normalizes non-ASCII punctuation so standard Helvetica Type1 fonts render cleanly.
 */
function sanitizePdfText(input: string): string {
  return input
    .replace(/[–—]/g, '-')
    .replace(/[•·]/g, '|')
    .replace(/[₹]/g, 'Rs. ')
    .replace(/[µ]/g, 'u')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a real, standards-compliant PDF 1.4 Blob from a DSD DiagnosticReport
 * so every patient report can be opened inside the secure PDF viewer and downloaded as a .pdf file.
 */
export function generateDiagnosticReportPdfBlob(report: DiagnosticReport): Blob {
  const commands: string[] = [];

  const addText = (
    text: string,
    x: number,
    y: number,
    size = 10,
    bold = false,
    r = 0.08,
    g = 0.1,
    b = 0.14
  ) => {
    const font = bold ? 'F2' : 'F1';
    commands.push(
      `BT /${font} ${size} Tf ${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} rg 1 0 0 1 ${x} ${y} Tm (${sanitizePdfText(text)}) Tj ET`
    );
  };

  const addRect = (x: number, y: number, w: number, h: number, r: number, g: number, b: number) => {
    commands.push(`${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} rg ${x} ${y} ${w} ${h} re f`);
  };

  const addLine = (x1: number, y1: number, x2: number, y2: number, r = 0.85, g = 0.88, b = 0.91) => {
    commands.push(`${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} RG 0.8 w ${x1} ${y1} m ${x2} ${y2} l S`);
  };

  // Header Banner (Dark Slate + Warm Orange Accent)
  addRect(36, 710, 523, 96, 0.06, 0.09, 0.16);
  addRect(36, 706, 523, 4, 0.92, 0.35, 0.05);

  addText('DR. SHASTRI DIAGNOSTICS (DSD)', 52, 778, 16, true, 0.98, 0.45, 0.09);
  addText('Pathology & 12-Lead Digital ECG Reference Laboratory', 52, 760, 10, false, 0.88, 0.91, 0.95);
  addText(DSD_FLAGSHIP_INFO.address, 52, 742, 8.5, false, 0.72, 0.76, 0.82);
  addText(`Email: ${DSD_FLAGSHIP_INFO.email}  |  Hours: ${DSD_FLAGSHIP_INFO.hours}`, 52, 726, 8.5, false, 0.72, 0.76, 0.82);

  addText(`REPORT ID: ${report.id}`, 405, 778, 9.5, true, 0.98, 0.75, 0.25);
  addText(`REPORT DATE: ${report.reportDate}`, 405, 762, 9, false, 0.9, 0.93, 0.97);
  addText(`STATUS: ${report.status.toUpperCase()}`, 405, 746, 9, true, 0.3, 0.88, 0.65);

  // Patient Metadata Strip
  addRect(36, 632, 523, 60, 0.97, 0.98, 0.99);
  addLine(36, 692, 559, 692);
  addLine(36, 632, 559, 632);

  addText('PATIENT NAME', 50, 675, 7.5, true, 0.45, 0.5, 0.58);
  addText(report.patientName, 50, 661, 10.5, true);
  addText(`Age / Gender: ${report.age} Yrs / ${report.gender}`, 50, 645, 9, false, 0.3, 0.35, 0.42);

  addText('DIAGNOSTIC PANEL', 240, 675, 7.5, true, 0.45, 0.5, 0.58);
  addText(report.testName, 240, 661, 10, true);
  addText(`Category: ${report.testCategory || 'Pathology'}  |  Booking: ${report.bookingDate}`, 240, 645, 8.5, false, 0.3, 0.35, 0.42);

  addText('REFERRING & SIGN-OFF', 430, 675, 7.5, true, 0.45, 0.5, 0.58);
  addText(report.doctorRef, 430, 661, 8.5, true);
  addText(report.pathologist, 430, 645, 8, false, 0.3, 0.35, 0.42);

  // Clinical Interpretation Box
  let cursorY = 608;
  addText('PATHOLOGIST CLINICAL INTERPRETATION SUMMARY', 40, cursorY, 9, true, 0.72, 0.28, 0.04);
  cursorY -= 15;
  const summaryLines = wrapText(report.overallSummary || 'Verified clinical diagnostic report.', 96);
  summaryLines.slice(0, 4).forEach((line) => {
    addText(line, 40, cursorY, 9, false, 0.2, 0.24, 0.3);
    cursorY -= 13;
  });

  if (report.qcTraceability) {
    cursorY -= 2;
    addText(
      `GLP QC TRACE: ${report.qcTraceability.qcLotId} | ${report.qcTraceability.calibrationStatus} | ${report.qcTraceability.coldChainSpec}`,
      40,
      cursorY,
      8,
      true,
      0.06,
      0.48,
      0.3
    );
    cursorY -= 10;
  }

  cursorY -= 10;
  addLine(36, cursorY, 559, cursorY, 0.8, 0.84, 0.88);
  cursorY -= 18;

  // Parameter Table Header
  addRect(36, cursorY - 6, 523, 22, 0.94, 0.96, 0.98);
  addText('TEST INVESTIGATION', 46, cursorY, 8.5, true, 0.2, 0.25, 0.33);
  addText('OBSERVED VALUE', 265, cursorY, 8.5, true, 0.2, 0.25, 0.33);
  addText('UNIT', 360, cursorY, 8.5, true, 0.2, 0.25, 0.33);
  addText('BIOLOGICAL REFERENCE', 415, cursorY, 8.5, true, 0.2, 0.25, 0.33);
  addText('FLAG', 522, cursorY, 8.5, true, 0.2, 0.25, 0.33);
  cursorY -= 24;

  // Table Rows
  for (const param of report.parameterResults.slice(0, 14)) {
    if (cursorY < 110) break;

    const isFlagged = param.status === 'High' || param.status === 'Critical';
    const isLow = param.status === 'Low';

    if (isFlagged) {
      addRect(36, cursorY - 6, 523, 20, 1.0, 0.95, 0.95);
    } else if (isLow) {
      addRect(36, cursorY - 6, 523, 20, 1.0, 0.97, 0.92);
    }

    const nameLines = wrapText(param.parameterName, 36);
    addText(nameLines[0] || param.parameterName, 46, cursorY, 9, true);
    addText(param.resultValue, 265, cursorY, 9, true, isFlagged ? 0.78 : 0.08, isFlagged ? 0.12 : 0.1, isFlagged ? 0.12 : 0.14);
    addText(param.unit, 360, cursorY, 8.5, false, 0.35, 0.4, 0.48);
    addText(param.referenceRange, 415, cursorY, 8, false, 0.35, 0.4, 0.48);
    addText(
      param.status.toUpperCase(),
      522,
      cursorY,
      8,
      true,
      isFlagged ? 0.8 : isLow ? 0.78 : 0.06,
      isFlagged ? 0.14 : isLow ? 0.45 : 0.5,
      isFlagged ? 0.14 : isLow ? 0.06 : 0.28
    );

    addLine(36, cursorY - 7, 559, cursorY - 7, 0.92, 0.94, 0.96);
    cursorY -= 22;
  }

  // Footer Sign-off
  addLine(36, 78, 559, 78, 0.8, 0.84, 0.88);
  addText('Dr. Shastri Diagnostics Clinical Board - Electronically Verified Report', 42, 60, 9, true);
  addText(
    'Note: Correlate diagnostic biomarkers with clinical history. Verify urgent values with your physician.',
    42,
    46,
    8,
    false,
    0.45,
    0.5,
    0.56
  );

  const streamContent = commands.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function getSafeReportFilename(report: DiagnosticReport): string {
  const safePatient = report.patientName.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');
  const safeId = report.id.replace(/[^a-z0-9-]+/gi, '');
  return `${safeId}-${safePatient || 'Patient'}.pdf`;
}
