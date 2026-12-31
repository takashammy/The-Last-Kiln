import { useEffect, useRef, useState } from 'react';
import { formatDynastySealName, type FiredTabletRecord } from '@last-kiln/sim';
import { getUiSprite, getVerdictStampSprite } from '../assets/assetManifest';
import { soundEngine } from '../audio/soundscape';
import { useGameStore } from '../store/gameStore';

interface RelicItem {
  id: string;
  label: string;
  kind: 'tablet' | 'seal' | 'votive';
  xPct: number;
  yPct: number;
  tag: string;
  detail: string;
  tablet?: FiredTabletRecord;
}

export function ExcavationTrenchView({ onComplete }: { onComplete: () => void }) {
  const game = useGameStore((s) => s.game);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const brushingRef = useRef(false);
  const lastSoundRef = useRef(0);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [selectedRelic, setSelectedRelic] = useState<RelicItem | null>(null);

  const report = game.epilogue;
  const tablets = (report?.tablets ?? []).slice(0, 4);
  const ashTexture = getUiSprite('excavation_trench_ash');
  const brushCursor = getUiSprite('excavation_brush_cursor');
  const votiveSprite = getVerdictStampSprite('relic_melted_votive');
  const sealSprite = getVerdictStampSprite(`motif_${game.customSeal?.authority ?? 'baal'}`);

  const relics: RelicItem[] = [
    ...tablets.map((t, i) => ({
      id: `relic-tab-${i}`,
      label: `Tablet #${i + 1}`,
      kind: 'tablet' as const,
      xPct: [19, 44, 69, 84][i] ?? 50,
      yPct: [34, 62, 30, 68][i] ?? 50,
      tag:
        t.revisionMode === 'scraped'
          ? 'RAKING-LIGHT ERASURE'
          : t.revisionMode === 'propaganda'
            ? 'GILDED TRIUMPH HYMN'
            : t.damaged
              ? 'FRACTURED SHARD'
              : 'INTACT ROYAL TABLET',
      detail: `“${t.quote}”`,
      tablet: t,
    })),
    {
      id: 'relic-seal',
      label: 'Cylinder Seal',
      kind: 'seal',
      xPct: 30,
      yPct: 70,
      tag: 'DYNASTY CYLINDER SEAL',
      detail: formatDynastySealName(game.customSeal),
    },
    {
      id: 'relic-votive',
      label: 'Melted Votive',
      kind: 'votive',
      xPct: 58,
      yPct: 48,
      tag: 'TEMPLE ASH STRATUM',
      detail: `Recovered ${report?.yearExcavated ?? 1929} CE beneath the collapsed cedar roof beam (${report?.trenchCode ?? 'TR-1929'}).`,
    },
  ];

  // Paint ash layer onto the overlay canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const paintFallbackAsh = () => {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#4a4138';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(128, 114, 96, 0.35)';
      for (let i = 0; i < 600; i++) {
        const x = (i * 73) % canvas.width;
        const y = (i * 137) % canvas.height;
        ctx.fillRect(x, y, 6, 4);
      }
      ctx.fillStyle = '#e8dcc2';
      ctx.font = '600 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Sweep the ash bed to uncover your baked archive', canvas.width / 2, canvas.height / 2);
    };

    paintFallbackAsh();
    if (ashTexture) {
      const img = new Image();
      img.onload = () => {
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = ashTexture;
    }
  }, [ashTexture]);

  const brushAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'destination-out';
    const grad = ctx.createRadialGradient(x, y, 10, x, y, 64);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 64, 0, Math.PI * 2);
    ctx.fill();

    const now = performance.now();
    if (now - lastSoundRef.current > 240) {
      lastSoundRef.current = now;
      soundEngine.playPapyrusRustle();
    }

    const xPct = (x / canvas.width) * 100;
    const yPct = (y / canvas.height) * 100;
    setRevealedIds((curr) => {
      const added: string[] = [];
      for (const r of relics) {
        if (!curr.includes(r.id) && Math.hypot(xPct - r.xPct, yPct - r.yPct) < 14) {
          added.push(r.id);
        }
      }
      return added.length > 0 ? [...curr, ...added] : curr;
    });
  };

  if (!report) return null;

  return (
    <main className="excavation-stage" aria-label="1929 Excavation Trench Finale">
      <header className="stepper-row" style={{ flexWrap: 'wrap', gap: '10px', marginBlockEnd: '10px' }}>
        <div>
          <div className="folio-kicker" style={{ color: '#e2a45a' }}>
            {report.yearExcavated} CE EXCAVATION TRENCH • {report.trenchCode}
          </div>
          <h1 className="display-font" style={{ fontSize: '1.65rem', color: '#fbf2de' }}>
            Sweep the Ash Horizon
          </h1>
          <p style={{ fontSize: '0.88rem', color: '#dfd0b4', display: 'flex', alignItems: 'center', gap: '8px' }}>
            {brushCursor && (
              <img
                src={brushCursor}
                alt=""
                aria-hidden="true"
                style={{ inlineSize: '22px', blockSize: '22px', objectFit: 'contain', flexShrink: 0 }}
              />
            )}
            <span>
              Drag your horsehair brush across the 3,000-year ash layer to uncover your baked tablets, custom seal, and votives ({revealedIds.length}/{relics.length} uncovered).
            </span>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            id="btn-skip-excavation"
            className="btn-subtle"
            onClick={onComplete}
          >
            Skip to Full Report
          </button>
          <button
            type="button"
            id="btn-compile-dossier"
            className="kiln-btn"
            onClick={onComplete}
          >
            Compile Excavation Dossier →
          </button>
        </div>
      </header>

      <div className="trench-canvas-wrap">
        <div className="trench-bed">
          {relics.map((r) => {
            const isFound = revealedIds.includes(r.id);
            return (
              <button
                key={r.id}
                type="button"
                className="trench-relic-btn"
                data-found={isFound}
                data-kind={r.kind}
                style={{ left: `${r.xPct}%`, top: `${r.yPct}%` }}
                onClick={() => setSelectedRelic(r)}
              >
                {r.kind === 'votive' && votiveSprite && (
                  <img src={votiveSprite} alt="" aria-hidden="true" className="trench-relic-icon" />
                )}
                {r.kind === 'seal' && sealSprite && (
                  <img src={sealSprite} alt="" aria-hidden="true" className="trench-relic-icon" />
                )}
                <span>{r.label}</span>
              </button>
            );
          })}
        </div>

        <canvas
          ref={canvasRef}
          width={960}
          height={460}
          className="trench-ash-canvas"
          style={{ cursor: brushCursor ? `url("${brushCursor}") 8 8, crosshair` : 'crosshair' }}
          onPointerDown={(e) => {
            brushingRef.current = true;
            brushAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (brushingRef.current) brushAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            brushingRef.current = false;
          }}
          onPointerLeave={() => {
            brushingRef.current = false;
          }}
        />
      </div>

      {selectedRelic && (
        <article className="trench-tag-card">
          <div className="stepper-row">
            <span className="decree-kicker">{selectedRelic.tag}</span>
            <button
              type="button"
              className="btn-subtle"
              style={{ fontSize: '0.68rem', padding: '2px 8px' }}
              onClick={() => setSelectedRelic(null)}
            >
              Close Tag
            </button>
          </div>
          <h3 className="display-font" style={{ fontSize: '1.02rem' }}>{selectedRelic.label}</h3>
          <p style={{ fontSize: '0.88rem', fontStyle: 'italic', lineHeight: 1.45 }}>{selectedRelic.detail}</p>
        </article>
      )}
    </main>
  );
}
