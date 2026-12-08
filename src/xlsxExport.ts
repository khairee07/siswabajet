export interface XlsxTableOptions {
  sheetName: string;
  headers: string[];
  rows: Array<Array<string | number>>;
  numericColumns?: number[];
  columnMinWidths?: number[];
  summaryRow?: {
    labelColumnIndex: number;
    label: string;
    sumColumnIndex: number;
    sumValue: number;
  };
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function escapeXml(raw: string): string {
  // Strip invalid XML 1.0 control characters while preserving tab/newline/carriage return.
  const cleaned = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');
  return cleaned
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colIndexToLetter(index: number): string {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function sanitizeSheetName(name: string): string {
  const cleaned = name.replace(/[\\/?*[\]:]/g, ' ').trim();
  return (cleaned || 'Expenses').slice(0, 31);
}

function inlineStringCell(ref: string, styleIdx: number, value: string): string {
  const safe = escapeXml(value);
  const preserve = /^\s|\s$/.test(value) ? ' xml:space="preserve"' : '';
  return `<c r="${ref}" t="inlineStr" s="${styleIdx}"><is><t${preserve}>${safe}</t></is></c>`;
}

function buildWorksheetXml(options: XlsxTableOptions): string {
  const { headers, rows, summaryRow } = options;
  const numericSet = new Set(options.numericColumns ?? []);
  const colCount = headers.length;

  // Compute safe widths so dates, descriptions, and amounts never collapse to ### in Excel.
  const widths = headers.map((h, colIdx) => {
    let maxLen = h.length;
    for (const row of rows) {
      const val = row[colIdx];
      const len = typeof val === 'number' ? val.toFixed(2).length : String(val ?? '').length;
      if (len > maxLen) maxLen = len;
    }
    if (summaryRow) {
      if (colIdx === summaryRow.labelColumnIndex && summaryRow.label.length > maxLen) {
        maxLen = summaryRow.label.length;
      }
      if (colIdx === summaryRow.sumColumnIndex) {
        const sumLen = summaryRow.sumValue.toFixed(2).length + 2;
        if (sumLen > maxLen) maxLen = sumLen;
      }
    }
    const minW = options.columnMinWidths?.[colIdx] ?? 11;
    return Math.min(44, Math.max(minW, maxLen + 4));
  });

  const colsXml = widths
    .map(
      (w, idx) =>
        `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`,
    )
    .join('');

  const xmlRows: string[] = [];

  // Header row (Row 1)
  const headerCells = headers
    .map((h, colIdx) => inlineStringCell(`${colIndexToLetter(colIdx)}1`, 1, h))
    .join('');
  xmlRows.push(`<row r="1" ht="24" customHeight="1">${headerCells}</row>`);

  // Data rows (Rows 2 .. N+1)
  rows.forEach((row, rIdx) => {
    const excelRow = rIdx + 2;
    const cellsXml: string[] = [];
    for (let colIdx = 0; colIdx < colCount; colIdx += 1) {
      const ref = `${colIndexToLetter(colIdx)}${excelRow}`;
      const val = row[colIdx] ?? '';
      if (numericSet.has(colIdx)) {
        const num = typeof val === 'number' ? val : Number.parseFloat(String(val));
        const safeNum = Number.isFinite(num) ? num : 0;
        cellsXml.push(`<c r="${ref}" t="n" s="2"><v>${safeNum.toFixed(2)}</v></c>`);
      } else {
        cellsXml.push(inlineStringCell(ref, 0, String(val)));
      }
    }
    xmlRows.push(`<row r="${excelRow}" ht="20" customHeight="1">${cellsXml.join('')}</row>`);
  });

  // Summary total row (Row N+2)
  if (summaryRow && rows.length > 0) {
    const totalRowIdx = rows.length + 2;
    const sumColLetter = colIndexToLetter(summaryRow.sumColumnIndex);
    const sumFormula = `SUM(${sumColLetter}2:${sumColLetter}${rows.length + 1})`;
    const cellsXml: string[] = [];
    for (let colIdx = 0; colIdx < colCount; colIdx += 1) {
      const ref = `${colIndexToLetter(colIdx)}${totalRowIdx}`;
      if (colIdx === summaryRow.labelColumnIndex) {
        cellsXml.push(inlineStringCell(ref, 3, summaryRow.label));
      } else if (colIdx === summaryRow.sumColumnIndex) {
        cellsXml.push(
          `<c r="${ref}" s="4"><f>${sumFormula}</f><v>${summaryRow.sumValue.toFixed(2)}</v></c>`,
        );
      } else {
        cellsXml.push(`<c r="${ref}" s="3"/>`);
      }
    }
    xmlRows.push(`<row r="${totalRowIdx}" ht="22" customHeight="1">${cellsXml.join('')}</row>`);
  }

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<sheetViews><sheetView workbookViewId="0">' +
    '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
    '</sheetView></sheetViews>' +
    '<sheetFormatPr defaultRowHeight="20"/>' +
    `<cols>${colsXml}</cols>` +
    `<sheetData>${xmlRows.join('')}</sheetData>` +
    '</worksheet>'
  );
}

function buildStylesXml(): string {
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1">' +
    '<numFmt numFmtId="164" formatCode="#,##0.00"/>' +
    '</numFmts>' +
    '<fonts count="3">' +
    '<font><sz val="11"/><name val="Calibri"/><color rgb="FF1F2937"/></font>' +
    '<font><b/><sz val="11"/><name val="Calibri"/><color rgb="FF004D40"/></font>' +
    '<font><b/><sz val="11"/><name val="Calibri"/><color rgb="FF111827"/></font>' +
    '</fonts>' +
    '<fills count="4">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFE0F2F1"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF3F6F5"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="3">' +
    '<border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left/><right/><top/><bottom style="thin"><color rgb="FF99D5CE"/></bottom><diagonal/></border>' +
    '<border><left/><right/><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="double"><color rgb="FF94A3B8"/></bottom><diagonal/></border>' +
    '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="5">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="2" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
    '<xf numFmtId="164" fontId="2" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
    '</cellXfs>' +
    '</styleSheet>'
  );
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function createStoreZip(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // compression: STORE
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0x5421, true); // mod date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8
    cv.setUint16(10, 0, true); // STORE
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  // End of Central Directory (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalBytes = offset + centralSize + eocd.length;
  const archive = new Uint8Array(totalBytes);
  let cursor = 0;
  for (const part of localParts) {
    archive.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    archive.set(part, cursor);
    cursor += part.length;
  }
  archive.set(eocd, cursor);
  return archive;
}

export function buildXlsxBytesFromTable(options: XlsxTableOptions): Uint8Array {
  const encoder = new TextEncoder();
  const safeSheetName = sanitizeSheetName(options.sheetName);

  const contentTypesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '</Types>';

  const rootRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const workbookXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheets>' +
    `<sheet name="${escapeXml(safeSheetName)}" sheetId="1" r:id="rId1"/>` +
    '</sheets>' +
    '</workbook>';

  const workbookRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>';

  const stylesXml = buildStylesXml();
  const sheet1Xml = buildWorksheetXml(options);

  return createStoreZip([
    { name: '[Content_Types].xml', data: encoder.encode(contentTypesXml) },
    { name: '_rels/.rels', data: encoder.encode(rootRelsXml) },
    { name: 'xl/workbook.xml', data: encoder.encode(workbookXml) },
    { name: 'xl/_rels/workbook.xml.rels', data: encoder.encode(workbookRelsXml) },
    { name: 'xl/styles.xml', data: encoder.encode(stylesXml) },
    { name: 'xl/worksheets/sheet1.xml', data: encoder.encode(sheet1Xml) },
  ]);
}
