"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";

interface Props {
  reportTitle: string;
  reportRef: React.RefObject<HTMLDivElement | null>;
}

export function ReportExport({ reportTitle, reportRef }: Props) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (!reportRef.current) return;
    setExporting(true);

    try {
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import("jspdf"),
        import("html2canvas"),
      ]);

      const element = reportRef.current;
      const canvas = await html2canvas(element, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: "#0f172a",
        logging: false,
        windowWidth: element.scrollWidth,
        windowHeight: element.scrollHeight,
      });

      const imgWidth = 210; // A4 mm
      const pageHeight = 297; // A4 mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

      let yPosition = 0;
      let pageNum = 0;

      while (yPosition < imgHeight) {
        if (pageNum > 0) pdf.addPage();

        const sourceY = (yPosition * canvas.width) / imgWidth;
        const sourceH = Math.min(
          (pageHeight * canvas.width) / imgWidth,
          canvas.height - sourceY
        );

        const pageCanvas = document.createElement("canvas");
        pageCanvas.width = canvas.width;
        pageCanvas.height = sourceH;
        const ctx = pageCanvas.getContext("2d")!;
        ctx.drawImage(canvas, 0, -sourceY);

        pdf.addImage(
          pageCanvas.toDataURL("image/jpeg", 0.92),
          "JPEG",
          0,
          0,
          imgWidth,
          (sourceH * imgWidth) / canvas.width
        );

        yPosition += pageHeight;
        pageNum++;
      }

      const filename = `${reportTitle.replace(/\s+/g, "_")}_${
        new Date().toISOString().split("T")[0]
      }.pdf`;
      pdf.save(filename);
    } catch (err) {
      console.error("PDF export failed:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={exporting}
      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
    >
      {exporting ? (
        <>
          <Loader2 size={14} className="animate-spin" />
          Exporting…
        </>
      ) : (
        <>
          <Download size={14} />
          Export PDF
        </>
      )}
    </button>
  );
}
