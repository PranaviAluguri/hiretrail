import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Renders the resume HTML off-screen, captures it, and saves a multi-page A4 PDF.
export async function exportResumePdf(title, html) {
  const el = document.createElement('div');
  el.style.cssText =
    'position:fixed;left:-10000px;top:0;width:794px;padding:40px;background:#fff;color:#000;' +
    'font-family:Arial,sans-serif;font-size:14px;line-height:1.5;box-sizing:border-box';
  el.innerHTML = html;
  document.body.appendChild(el);
  try {
    const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff' });
    const pdf = new jsPDF('p', 'pt', 'a4');
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    const imgH = (canvas.height * pw) / canvas.width;
    const img = canvas.toDataURL('image/jpeg', 0.95);
    let remaining = imgH;
    let y = 0;
    pdf.addImage(img, 'JPEG', 0, y, pw, imgH);
    remaining -= ph;
    while (remaining > 0) {
      y -= ph;
      pdf.addPage();
      pdf.addImage(img, 'JPEG', 0, y, pw, imgH);
      remaining -= ph;
    }
    pdf.save(`${(title || 'resume').replace(/[^\w\- ]+/g, '')}.pdf`);
  } finally {
    document.body.removeChild(el);
  }
}
