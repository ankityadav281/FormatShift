import React from 'react';
import { Clock, Cpu, FolderLock, UserCheck, Workflow } from 'lucide-react';

export default function PrivacyBento() {
  return (
    <div className="bento-grid">
      {/* Item 1 — Anonymous by Design */}
      <article className="bento-card bento-span-5">
        <div className="bento-head">
          <div className="bento-title-row">
            <span className="bento-icon" aria-hidden="true">
              <UserCheck size={15} />
            </span>
            <h3 className="bento-title">Anonymous by Design</h3>
          </div>
          <p className="bento-desc">
            Zero account registration, no login wall, and no personal details collected.
            Sessions are identified locally in browser <span className="mono">sessionStorage</span> only.
          </p>
        </div>

        <div className="bento-visual">
          <div className="anon-badge-row">
            <span className="anon-pill">
              <span className="live-dot" aria-hidden="true" />
              <span>ANON_SESSION</span>
            </span>
            <span className="badge badge-success">NO_ACCOUNT_REQUIRED</span>
          </div>
        </div>
      </article>

      {/* Item 2 — Automatic File Deletion */}
      <article className="bento-card bento-span-7">
        <div className="bento-head">
          <div className="bento-title-row">
            <span className="bento-icon" aria-hidden="true">
              <Clock size={15} />
            </span>
            <h3 className="bento-title">Automatic File Deletion</h3>
          </div>
          <p className="bento-desc">
            Uploaded inputs and converted outputs are retained for 60 minutes. A scheduled backend
            cleanup sweep runs every 10 minutes to purge expired records and temporary files from disk.
          </p>
        </div>

        <div className="bento-visual">
          <div className="retention-meter-head">
            <span>RETENTION_WINDOW: 60 MIN</span>
            <span>SWEEP_INTERVAL: 10 MIN</span>
          </div>
          <div className="retention-segments" aria-hidden="true">
            <span className="retention-seg" />
            <span className="retention-seg" />
            <span className="retention-seg" />
            <span className="retention-seg" />
            <span className="retention-seg dim" />
            <span className="retention-seg dim" />
          </div>
        </div>
      </article>

      {/* Item 3 — Sandboxed Processing */}
      <article className="bento-card bento-span-6">
        <div className="bento-head">
          <div className="bento-title-row">
            <span className="bento-icon" aria-hidden="true">
              <Cpu size={15} />
            </span>
            <h3 className="bento-title">Sandboxed Processing</h3>
          </div>
          <p className="bento-desc">
            Every conversion runs in an isolated per-job scratch directory with magic-byte
            header validation and a strict 50-second execution timeout before cleanup.
          </p>
        </div>

        <div className="bento-visual">
          <div className="sandbox-status-line">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
              <span className="live-dot" aria-hidden="true" />
              <span>ISOLATED_PIPELINE</span>
            </span>
            <span className="badge">TIMEOUT: 50s · MAX: 50MB</span>
          </div>
        </div>
      </article>

      {/* Item 4 — Isolated File Storage */}
      <article className="bento-card bento-span-6">
        <div className="bento-head">
          <div className="bento-title-row">
            <span className="bento-icon" aria-hidden="true">
              <FolderLock size={15} />
            </span>
            <h3 className="bento-title">Isolated File Storage</h3>
          </div>
          <p className="bento-desc">
            Files live in non-public server directories guarded against path traversal and
            addressed exclusively via unguessable 128-bit cryptographic UUIDs.
          </p>
        </div>

        <div className="bento-visual">
          <div className="uuid-preview">
            <span className="uuid-code">uuid: xxxxxxxx-xxxx-4xxx-xxxx-xxxxxxxxxxxx</span>
            <span className="badge">PRIVATE_DIR</span>
          </div>
        </div>
      </article>

      {/* Item 5 — Simple Conversion Workflow */}
      <article className="bento-card bento-span-12">
        <div className="bento-head">
          <div className="bento-title-row">
            <span className="bento-icon" aria-hidden="true">
              <Workflow size={15} />
            </span>
            <h3 className="bento-title">Simple Conversion Workflow</h3>
          </div>
          <p className="bento-desc">
            Three deterministic steps from upload to verified output — backed by Sharp, PDFKit, pdf-lib, ExcelJS, and FFmpeg.
          </p>
        </div>

        <div className="workflow-steps">
          <div className="workflow-step">
            <span className="workflow-step-num">01</span>
            <div>
              <div className="workflow-step-title">Upload your file</div>
              <div className="workflow-step-desc">
                Drop any supported file up to 50 MB for signature validation.
              </div>
            </div>
          </div>

          <div className="workflow-step">
            <span className="workflow-step-num">02</span>
            <div>
              <div className="workflow-step-title">Select the target format</div>
              <div className="workflow-step-desc">
                Pick from verified outputs matched to your source file type.
              </div>
            </div>
          </div>

          <div className="workflow-step">
            <span className="workflow-step-num">03</span>
            <div>
              <div className="workflow-step-title">Download the result</div>
              <div className="workflow-step-desc">
                Preview inline or download immediately before the 60-minute purge.
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
