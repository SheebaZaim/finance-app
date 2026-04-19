import jsPDF from 'jspdf';
import 'jspdf-autotable';

declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: Record<string, unknown>) => jsPDF;
    lastAutoTable: { finalY: number };
  }
}

export function generatePDF(
  title: string,
  headers: string[],
  rows: string[][],
  summary?: { label: string; value: string }[]
) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header
  doc.setFontSize(20);
  doc.setTextColor(30, 64, 175);
  doc.text('PayrollOS', pageWidth / 2, 15, { align: 'center' });

  doc.setFontSize(12);
  doc.setTextColor(100, 100, 100);
  doc.text(title, pageWidth / 2, 23, { align: 'center' });

  doc.setFontSize(9);
  doc.setTextColor(150, 150, 150);
  doc.text(`Generated: ${new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })}`, pageWidth / 2, 29, { align: 'center' });

  // Draw line under header
  doc.setDrawColor(30, 64, 175);
  doc.setLineWidth(0.5);
  doc.line(14, 33, pageWidth - 14, 33);

  let startY = 40;

  // Summary section if provided
  if (summary && summary.length > 0) {
    doc.setFontSize(11);
    doc.setTextColor(30, 64, 175);
    doc.text('Summary', 14, startY);
    startY += 6;

    doc.setFontSize(9);
    doc.setTextColor(50, 50, 50);
    summary.forEach((item) => {
      doc.text(`${item.label}: ${item.value}`, 14, startY);
      startY += 5;
    });
    startY += 5;
  }

  // Table
  (doc as any).autoTable({
    startY,
    head: [headers],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 64, 175],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 7,
      textColor: 50,
      halign: 'center',
    },
    alternateRowStyles: {
      fillColor: [239, 246, 255],
    },
    margin: { top: 10, left: 14, right: 14 },
    styles: { cellPadding: 3, overflow: 'linebreak' },
  });

  // Footer
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(
      `PayrollOS Report | Page ${i} of ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    );
  }

  return doc;
}

export function downloadPDF(doc: jsPDF, filename: string) {
  doc.save(`${filename.replace(/\s+/g, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.pdf`);
}

export function printPDF(doc: jsPDF) {
  const pdfBlob = doc.output('blob');
  const url = URL.createObjectURL(pdfBlob);
  const printWindow = window.open(url, '_blank');
  if (printWindow) {
    printWindow.onload = () => {
      printWindow.print();
    };
  }
}
