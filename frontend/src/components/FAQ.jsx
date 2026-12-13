import React, { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'Do I need to sign up or create an account to use FormatShift?',
    a: 'No! FormatShift is completely anonymous and open to everyone. You do not need to register, provide an email, enter passwords, or create an account. Simply upload your file, pick your desired target format, and convert instantly.'
  },
  {
    q: 'How long are my uploaded and converted files stored?',
    a: 'All files are automatically and permanently deleted from our server storage after 60 minutes. We run an automated background retention sweep every 10 minutes to safely purge expired files and temporary directories.'
  },
  {
    q: 'What is the maximum upload file size supported?',
    a: 'FormatShift supports files up to 50 MB per conversion. This ensures lightning-fast processing speeds and prevents memory exhaustion on heavy conversions.'
  },
  {
    q: 'Are conversions genuine or simulated?',
    a: 'Every single conversion is 100% genuine and executed by production-grade engines: Sharp for image transcoding, PDFKit & pdf-lib for documents, ExcelJS for spreadsheets, and FFmpeg for audio/video media transcoding.'
  },
  {
    q: 'Can other users see or download my files?',
    a: 'No. Every conversion is assigned an unpredictable, cryptographically random public identifier (UUID). Conversions are isolated in private directories and cannot be listed or accessed by other visitors.'
  },
  {
    q: 'Why can I not convert certain formats like PPTX if LibreOffice is not installed?',
    a: 'We strictly advertise only genuine converters that are verified to be installed and working on the server. If an external engine is unavailable, the application gracefully lets you know instead of fabricating a mock or broken file.'
  }
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggle = (index) => {
    setOpenIndex(openIndex === index ? -1 : index);
  };

  return (
    <div className="faq-container">
      <div className="faq-list">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={idx} className={`faq-item ${isOpen ? 'open' : ''}`}>
              <button
                type="button"
                className="faq-question-btn"
                onClick={() => toggle(idx)}
                aria-expanded={isOpen}
              >
                <span>{item.q}</span>
                {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>
              {isOpen && (
                <div className="faq-answer">
                  <p>{item.a}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

