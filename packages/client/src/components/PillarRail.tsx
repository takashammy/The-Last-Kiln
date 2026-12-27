import { PILLAR_META, type PillarId } from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';
import { getFxSprite } from '../assets/assetManifest';
import { PillarGlyph } from './Glyphs';

const PILLAR_ORDER: PillarId[] = [
  'metallurgy',
  'literacy',
  'maritime',
  'agriculture',
  'diplomacy',
];

export function PillarRail() {
  const game = useGameStore((s) => s.game);
  const openDismantleModal = useGameStore((s) => s.openDismantleModal);
  const canVoluntaryDismantle =
    game.phase === 'relief_map' || game.phase === 'palace_decrees';
  const crackWeb = getFxSprite('fx_crack_web');

  return (
    <aside className="panel-surface pillar-rail-panel" aria-label="Five Civilizational Pillars">
      <div className="panel-header">
        <h2 className="panel-title">Reverse Tech Tree</h2>
        <span className="tabular" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          Collapse {game.globalCollapseIndex}%
        </span>
      </div>

      <ul className="pillar-list">
        {PILLAR_ORDER.map((pid) => {
          const p = game.pillars[pid];
          const meta = PILLAR_META[pid];
          const tierInfo = meta.tiers[p.tier];
          const isPending = game.pendingPillarDowngrades.includes(pid);

          return (
            <li
              key={pid}
              className="pillar-card"
              data-tier={p.tier}
              data-pending={isPending}
              style={{ position: 'relative', overflow: 'hidden' }}
            >
              {crackWeb && (p.tier <= 2 || isPending) && (
                <img
                  src={crackWeb}
                  alt=""
                  aria-hidden="true"
                  className="decay-crack-layer"
                  style={{ opacity: p.tier === 1 || isPending ? 0.36 : 0.2 }}
                />
              )}
              <div className="pillar-row">
                <span className="pillar-name">
                  <PillarGlyph pillar={pid} tier={p.tier} size={18} />
                  <span>{meta.name}</span>
                </span>
                <span
                  className="tier-notches"
                  role="img"
                  aria-label={`Tier ${p.tier} of 4`}
                >
                  {[1, 2, 3, 4].map((slot) => (
                    <span
                      key={slot}
                      className="tier-notch"
                      data-filled={slot <= p.tier}
                      data-tier={p.tier}
                    />
                  ))}
                </span>
              </div>

              <div className="pillar-subtitle">
                <strong>T{p.tier}:</strong> {tierInfo.title}
              </div>

              <div className="stability-bar-track" aria-hidden="true">
                <div
                  className="stability-bar-fill"
                  data-low={p.stability <= 30}
                  style={{ width: `${p.stability}%` }}
                />
              </div>

              <div className="pillar-foot">
                <span className="tabular">
                  {isPending ? 'COLLAPSING!' : `Stability ${p.stability}%`}
                </span>
                {p.tier > 1 && (canVoluntaryDismantle || isPending) && (
                  <button
                    type="button"
                    id={`btn-dismantle-${pid}`}
                    className="btn-dismantle"
                    onClick={() => openDismantleModal(pid)}
                  >
                    {isPending ? 'Break Seal' : 'Dismantle'}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
