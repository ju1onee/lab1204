import { useEffect, useId, useState } from 'react';
import { Background } from '../components/common';
import { asset, preload } from '../data/assets';
import {
  choose,
  closet,
  fitted,
  hanger,
  hangerSource,
  hasOutfit,
  outfitLayers,
  type Garment,
  type Outfit,
} from '../data/clothes';
import { box, WORLD_HEIGHT, WORLD_WIDTH } from '../data/layout';
import type { Gender } from '../data/story';

export function Wardrobe({
  gender,
  outfit,
  change,
  finish,
}: {
  gender: Gender;
  outfit: Outfit;
  change: (outfit: Outfit) => void;
  finish: () => void;
}) {
  const [preview, setPreview] = useState<Garment>();
  const [notice, setNotice] = useState('');
  useEffect(() => {
    closet[gender].forEach((garment) => preload(garment.id));
  }, [gender]);
  return (
    <>
      <Background art={gender === 'male' ? 'wardrobeMale' : 'wardrobeFemaleFilled'} />
      {closet[gender].map((garment, index) => {
        const selected = outfit[garment.slot]?.id === garment.id;
        return (
          <button
            type="button"
            className={`hanger hanger-${gender} slot-${garment.slot}`}
            key={garment.id}
            style={box(hanger(gender, index))}
            aria-label={garment.name}
            aria-pressed={selected}
            onPointerEnter={() => setPreview(garment)}
            onPointerLeave={() => setPreview(undefined)}
            onFocus={(event) => {
              if (event.currentTarget.matches(':focus-visible')) setPreview(garment);
            }}
            onBlur={() => setPreview(undefined)}
            onClick={() => {
              setPreview(garment);
              change(choose(outfit, garment));
              setNotice('');
            }}
          >
            {selected && <span className="garment-check" aria-hidden="true">✓</span>}
          </button>
        );
      })}
      {preview && (
        <aside className="wardrobe-preview paper" data-gender={gender}>
          <img src={asset(preview.id)} alt={preview.name} />
        </aside>
      )}
      <div className="wardrobe-actions">
        {notice && <span className="wardrobe-notice paper" role="status">{notice}</span>}
        <button
          className="btn primary"
          onClick={() => (hasOutfit(outfit) ? finish() : setNotice('옷을 조금 더 골라볼까?'))}
        >
          선택 완료
        </button>
      </div>
    </>
  );
}

export function OutfitRack({
  gender,
  outfit,
  redo,
  finish,
}: {
  gender: Gender;
  outfit: Outfit;
  redo?: () => void;
  finish?: () => void;
}) {
  const clipId = useId();
  const visibleTop = outfit.dress || outfit.outer || outfit.top;
  const sample = visibleTop && hangerSource(gender, visibleTop);
  const wardrobeArt = gender === 'male' ? 'wardrobeMale' : 'wardrobeFemaleFilled';
  const centre = gender === 'male' ? 911 : 913;
  const shoulders = sample?.shoulders;
  const cropHeight = shoulders ? Math.max(shoulders[1], shoulders[3]) + 4 : (sample?.crown ?? 0);
  const hangerHeight = visibleTop && sample && !shoulders
    ? fitted(gender, visibleTop, false)[1] - 243 + 5
    : cropHeight + 5;
  return (
    <>
      <Background art={gender === 'male' ? 'rackDressedMale' : 'rackDressedFemale'} />
      {sample && (
        <svg className="rack-hanger" style={box([centre - 42, 243, 84, hangerHeight])}
          viewBox={`-42 0 84 ${cropHeight}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <clipPath id={clipId}>
              <path d={`M${sample.hook - 1.6} 0h3.2Q${sample.hook + 1.6} 5 1.5 10V${sample.crown + 1}h-3V10Q${sample.hook - 1.6} 5 ${sample.hook - 1.6} 0Z`} />
              {shoulders && (
                <path d={`M-5 ${sample.crown + 4} Q0 ${sample.crown - 4} 6 ${sample.crown + 4}
                  Q8 ${sample.crown + 11} ${shoulders[2]} ${shoulders[3] - 3} l-1 4
                  Q5 ${sample.crown + 15} 0 ${sample.crown + 11}
                  Q-6 ${sample.crown + 16} ${-shoulders[0]} ${shoulders[1] + 1} l-1 -4
                  Q-10 ${sample.crown + 13} -5 ${sample.crown + 4}Z`} />
              )}
            </clipPath>
          </defs>
          <image href={asset(wardrobeArt)} x={-sample.x} y={-sample.rail}
            width={WORLD_WIDTH} height={WORLD_HEIGHT} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId})`} />
        </svg>
      )}
      {outfitLayers.map((slot) => {
        const garment = outfit[slot];
        return (
          garment && (
            <img
              key={slot}
              className="fitted-garment"
              src={asset(garment.id)}
              alt={garment.name}
              style={box(fitted(gender, garment, Boolean(outfit.outer)))}
            />
          )
        );
      })}
      {finish && (
        <div className="scene-actions actions">
          <button className="btn" onClick={redo}>
            다시 고르기
          </button>
          <button className="btn primary" onClick={finish}>
            이대로 입기
          </button>
        </div>
      )}
    </>
  );
}
