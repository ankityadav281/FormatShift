import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'Do I need to sign up or create an account to use FormatShift?',
    a: 'No. FormatShift is completely anonymous and open to everyone. You do not need to register, provide an email, enter passwords, or create an account. Simply upload your file, pick your desired target format, and convert instantly.'
  },
  {
    q: 'How long are my uploaded and converted files stored?',
    a: 'All files are automatically and permanently deleted from server storage after 60 minutes. An automated background retention sweep runs every 10 minutes to purge expired files and temporary directories.'
  },
  {
    q: 'What is the maximum upload file size supported?',
    a: 'FormatShift supports files up to 50 MB per conversion. This ensures fast processing speeds and prevents memory exhaustion on heavy conversions.'
  },
  {
    q: 'Are conversions genuine or simulated?',
    a: 'Every conversion is executed by production libraries: Sharp for image transcoding, PDFKit & pdf-lib for documents, ExcelJS for spreadsheets, and FFmpeg for audio/video media transcoding.'
  },
  {
    q: 'Can other users see or download my files?',
    a: 'No. Every conversion is assigned an unpredictable, cryptographically random public identifier (UUID). Conversions are isolated in private directories and cannot be listed or accessed by other visitors.'
  },
  {
    q: 'Why might certain Office conversions like PPTX require LibreOffice?',
    a: 'We strictly report verified converters supported on the server. If an external Office engine is unavailable in the host environment, the backend returns a clear error instead of fabricating a broken file.'
  }
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggle = (index) => {
    setOpenIndex((prev) => (prev === index ? -1 : index));
  };

  return (
    <div className="faq-list">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        const panelId = `faq-answer-${idx}`;
        const buttonId = `faq-question-${idx}`;

        return (
          <div key={idx} className={`faq-item ${isOpen ? 'open' : ''}`}>
            <button
              id={buttonId}
              type="button"
              className="faq-question-btn"
              onClick={() => toggle(idx)}
              aria-expanded={isOpen}
              aria-controls={panelId}
            >
              <span>{item.q}</span>
              <ChevronDown size={16} className="faq-chevron" aria-hidden="true" />
            </button>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className="faq-answer-grid"
            >
              <div className="faq-answer-inner">
                <div className="faq-answer">{item.a}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
