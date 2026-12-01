import { Download, ExternalLink, FileText, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  downloadProjectDocument,
  resolvePreviewPdfBlob,
} from '../../services/pdfDocumentService';
import type { QualityProject, UploadedFileMeta } from '../../types/quality';
import { formatFileSize } from '../../utils/workflowEngine';
import { BTN } from './uiTokens';

interface PdfPreviewModalProps {
  project: QualityProject;
  file: UploadedFileMeta | null;
  onClose: () => void;
}

export function PdfPreviewModal({ project, file, onClose }: PdfPreviewModalProps) {
  const { t } = useLanguage();
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!file) {
      setPdfUrl(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    setIsLoading(true);

    resolvePreviewPdfBlob(project, file)
      .then(({ blob }) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setPdfUrl(createdUrl);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [project, file]);

  if (!file) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/65 p-4 backdrop-blur-[2px]"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-navy-200 bg-white shadow-2xl">
        {/* Deep Navy Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-navy-800 bg-navy-950 px-6 py-4 text-white">
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold text-crimson-300">
              {t(
                `ตัวอย่างเอกสาร PDF (Step ${file.step}) · ${project.projectCode}`,
                `PDF Preview (Step ${file.step}) · ${project.projectCode}`,
              )}
            </p>
            <h4 id="pdf-preview-title" className="mt-0.5 truncate text-base font-bold text-white">
              {file.fileName}
            </h4>
            <p className="text-xs text-navy-200 tabular-nums">
              {file.fileType} · {formatFileSize(file.fileSizeBytes)} ·{' '}
              {t(`อัปโหลดโดย ${file.uploadedBy}`, `Uploaded by ${file.uploadedBy}`)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('ปิดหน้าต่างตัวอย่าง PDF', 'Close PDF preview')}
            className="rounded-xl border border-navy-700 bg-navy-900 p-2 text-navy-200 transition-colors hover:bg-navy-800 hover:text-white cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* PDF Viewer Body */}
        <div className="flex-1 overflow-y-auto bg-navy-50 p-4">
          {isLoading ? (
            <div className="flex h-[55vh] items-center justify-center rounded-xl border border-navy-200 bg-white text-sm text-navy-800">
              {t('กำลังเตรียมเอกสาร PDF...', 'Preparing PDF document...')}
            </div>
          ) : pdfUrl ? (
            <iframe
              src={pdfUrl}
              title={file.fileName}
              className="h-[58vh] w-full rounded-xl border border-navy-200 bg-white"
            />
          ) : (
            <div className="flex h-[45vh] flex-col items-center justify-center rounded-xl border border-navy-200 bg-white p-6 text-center">
              <FileText className="h-8 w-8 text-crimson-600" aria-hidden="true" />
              <p className="mt-2 text-sm font-bold text-navy-950">{file.fileName}</p>
              <p className="mt-1 text-xs text-slate-600">
                {t(
                  'สามารถกดปุ่มดาวน์โหลดไฟล์ PDF ด้านล่างเพื่อเปิดดูฉบับเต็มได้ทันที',
                  'Click the download button below to open the full PDF document.',
                )}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy-100 bg-white px-6 py-4">
          {pdfUrl ? (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={BTN.secondarySm}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('เปิดแท็บใหม่', 'Open in New Tab')}</span>
            </a>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2.5">
            <button type="button" onClick={onClose} className={BTN.secondary}>
              {t('ย้อนกลับ', 'Back')}
            </button>
            <button
              type="button"
              onClick={() => void downloadProjectDocument(project, file, file.fileType === 'PDF')}
              className={BTN.primary}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('ดาวน์โหลดไฟล์ PDF', 'Download PDF')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
