import { getUiSprite } from './assetManifest';

const UI_VAR_MAP: ReadonlyArray<readonly [string, string]> = [
  ['--ui-beam-intact', 'frame_beam_intact'],
  ['--ui-beam-cracked', 'frame_beam_cracked'],
  ['--ui-beam-scorched', 'frame_beam_scorched'],
  ['--ui-pillar-intact', 'frame_pillar_intact'],
  ['--ui-pillar-cracked', 'frame_pillar_cracked'],
  ['--ui-pillar-broken', 'frame_pillar_broken'],
  ['--ui-tablet-intact', 'tablet_intact'],
  ['--ui-tablet-chipped', 'tablet_chipped'],
  ['--ui-tablet-charred', 'tablet_charred'],
  ['--ui-decree-normal', 'decree_normal'],
  ['--ui-decree-signature', 'decree_signature'],
  ['--ui-decree-used', 'decree_used'],
  ['--ui-frame-modal', 'frame_modal'],
  ['--ui-tooltip-standard', 'tooltip_standard'],
  ['--ui-tooltip-warning', 'tooltip_warning'],
  ['--ui-felt-tray', 'frame_felt_tray'],
  ['--ui-tab-active', 'tab_active'],
  ['--ui-tab-inactive', 'tab_inactive'],
  ['--ui-bar-track', 'bar_track'],
  ['--ui-bar-bronze', 'bar_fill_bronze'],
  ['--ui-bar-verdigris', 'bar_fill_verdigris'],
  ['--ui-btn-primary-rest', 'btn_primary_rest'],
  ['--ui-btn-primary-hover', 'btn_primary_hover'],
  ['--ui-btn-primary-pressed', 'btn_primary_pressed'],
  ['--ui-btn-secondary-rest', 'btn_secondary_rest'],
  ['--ui-btn-secondary-hover', 'btn_secondary_hover'],
  ['--ui-clay-strip-blank', 'clay_strip_blank'],
  ['--ui-clay-strip-rolling', 'clay_strip_rolling'],
  ['--ui-clay-strip-stamped', 'clay_strip_stamped'],
  ['--ui-stepper-minus', 'stepper_minus'],
  ['--ui-stepper-plus', 'stepper_plus'],
  ['--ui-stepper-locked', 'stepper_locked'],
  ['--ui-toggle-off', 'toggle_off'],
  ['--ui-toggle-on', 'toggle_on'],
  ['--ui-toggle-locked', 'toggle_locked'],
  ['--ui-bowl-intact', 'bowl_intact'],
  ['--ui-bowl-chipped', 'bowl_chipped'],
  ['--ui-bowl-cracked', 'bowl_cracked'],
  ['--ui-panel-rail-stele', 'panel_rail_stele'],
  ['--ui-panel-parchment', 'panel_parchment_card'],
  ['--ui-panel-kiln-slate', 'panel_kiln_slate'],
  ['--ui-panel-clay-large', 'panel_clay_tablet_large'],
  ['--ui-panel-decree-limestone', 'panel_decree_limestone'],
  ['--ui-panel-bronze-wide', 'panel_bronze_plaque_wide'],
  ['--ui-intercept-wheel', 'intercept_wheel_plate'],
  ['--ui-panel-bargain', 'panel_bargain_strip'],
  ['--ui-panel-rival-monarch', 'panel_rival_monarch'],
  ['--ui-flashpoint-banner', 'flashpoint_banner'],
];

/**
 * Publishes all ingested carved stone, terracotta, papyrus, and bronze UI
 * sprites onto :root CSS custom properties so components can skin directly
 * with zero flat HTML boxes.
 */
export function applyUiAssetCssVars(): void {
  if (typeof document === 'undefined') return;
  const rootStyle = document.documentElement.style;
  for (const [cssVar, assetKey] of UI_VAR_MAP) {
    const url = getUiSprite(assetKey);
    if (url) {
      rootStyle.setProperty(cssVar, `url("${url}")`);
    }
  }
}
