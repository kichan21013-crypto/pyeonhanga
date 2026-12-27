import { calculateComfort, comfortText, COMFORT_LABELS } from './comfort-score.js';
import { recommendationReasons } from './search.js';
import { ACTIVITIES } from './rhythm.js';
import { verifiedFactBadges, verifiedFactItems } from './verified-facts.js';
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const safeUrl = value => /^(https?:\/\/|\/(?!\/))/.test(value || '') ? escapeHtml(value) : '';
export const placeUrl = p => `/places/${encodeURIComponent(p.slug)}/`;
export const ICONS = {
  leaf: '<path d="M20 4C8 2 2 8 5 15c3 7 14 5 15-11Z"/><path d="m5 20 10-11"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  food: '<path d="M5 3v6c0 4 6 4 6 0V3M8 3v19M20 22V3c-5 1-6 10 0 10"/>',
  garden: '<path d="M12 22V11m0 5C2 17 1 7 3 3c7 0 11 6 9 13Zm1-2c0-7 4-11 9-11 1 7-3 12-9 11Z"/>',
  travel: '<path d="m3 12 18-9-7 18-3-7-8-2Zm8 2L21 3"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  people: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m2-17a3 3 0 0 1 0 6m2 11v-4a5 5 0 0 0-2-4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  solo: '<circle cx="12" cy="7" r="4"/><path d="M5 22v-3a7 7 0 0 1 14 0v3"/>',
  cafe: '<path d="M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Zm13 1h2a3 3 0 1 1 0 6h-2M8 3v2m5-2v2M2 22h19"/>',
  sea: '<path d="M2 12q3-4 6 0t6 0 6 0M2 18q3-4 6 0t6 0 6 0"/><circle cx="17" cy="5" r="3"/>',
  parking: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9 17V7h4a3 3 0 1 1 0 6H9"/>',
  walking: '<circle cx="14" cy="4" r="2"/><path d="m8 22 3-7-1-5-4 4m5 1 5 3 1 4m-7-12 4-3 3 5 4 1"/>',
  stairs: '<path d="M2 20h6v-6h6V8h6V2M3 4h7M3 4v7m0-7 7 7"/>',
  restroom: '<path d="M5 22V3h14v19M10 8h4m-2-2v4m3 5v2"/>',
  noise: '<path d="m11 5-5 5H2v4h4l5 5V5Zm5 3q4 4 0 8M3 3l18 18"/>',
  seating: '<path d="M5 12V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M4 12h16v5H4zM6 17v5m12-5v5"/>',
  waiting: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  filters: '<path d="M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6m-6 0v6"/>',
  car: '<path d="m5 8 2-5h10l2 5M3 8h18v10H3zM5 18v3m14-3v3M6 12h2m8 0h2"/>',
  running: '<circle cx="16" cy="4" r="2"/><path d="m4 12 5-4 5 2 3 4h4M9 8l-2 7-4 6m8-8 3 5-2 4M6 5l4 1"/>',
  mountain: '<path d="m2 21 8-17 5 10 3-6 5 13H2Zm5-11 3 3 3-3"/>',
  bike: '<circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="m5 17 5-10 6 10H5m10-10h4l1 5M8 4h5"/>',
  rest: '<path d="M4 10v10m16-10v10M4 16h16M7 7v6h10V7M6 22v-2m12 2v-2"/>',
  culture: '<path d="m2 8 10-6 10 6H2Zm2 3v8m5-8v8m6-8v8m5-8v8M2 22h20"/>',
};
export function icon(name) { return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.leaf}</svg>`; }

function verifiedFactCount(p) {
  return verifiedFactItems(p).length;
}

export function scoreMarkup(p) {
  const score = calculateComfort(p.comfort);
  if (score.score !== null) return `<span class="score">편안함 <strong>${score.score}</strong><small>정보 신뢰도 ${score.confidence}</small></span>`;
  const factCount = verifiedFactCount(p);
  return factCount
    ? `<span class="data-confidence">${icon('check')} 확인된 이용정보 <strong>${factCount}</strong>가지</span>`
    : '<span class="data-confidence is-pending">이용정보 확인 중</span>';
}

const compactFact = value => String(value || '').length > 34 ? `${String(value).slice(0, 32)}…` : String(value || '');
function factBadgeMarkup(p) {
  const facts = verifiedFactBadges(p, 3);
  return facts.map(item => `<span>${icon('check')}${escapeHtml(item.label)} · ${escapeHtml(compactFact(item.text))}</span>`).join('');
}
// Display only source-backed, short visit details. Never infer availability or free admission.
export function quickVisitFacts(p, limit = 3) {
  if (!p.verifiedFacts?.verifiedAt || !(p.verifiedFacts?.sourceName || p.verifiedFacts?.sourceUrl)) return [];
  const items = verifiedFactItems(p);
  const priority = p.category === '맛집' ? ['대표메뉴','이용시간','주차','휴무'] : ['이용요금','이용시간','주차','휴무'];
  return priority.flatMap(label => {
    const item = items.find(x => x.label === label && x.kind === 'general');
    return item && item.text.length <= 26 && !/미확인|확인 필요|정보 없음/.test(item.text) ? [item] : [];
  }).slice(0, limit);
}
export function visitFactsMarkup(p, limit=2, detail=false) {
  const items=quickVisitFacts(p,limit);
  if(!items.length)return '';
  return '<div class="n94-visit-facts'+(detail?' n94-detail-facts':'')+'" aria-label="방문 안내">'+items.map(x=>'<span><small>'+escapeHtml(x.label)+'</small><strong>'+escapeHtml(x.text)+'</strong></span>').join('')+'</div>';
}
function verifiedFactsPanel(p) {
  const items = verifiedFactItems(p);
  if (!items.length) return '';
  const priority = ['이용시간', '이용요금', '주차', '휴무', '대표메뉴', '화장실', '메뉴'];
  const rank = label => { const i = priority.indexOf(label); return i < 0 ? 99 : i; };
  const ordered = [...items].sort((a, b) => rank(a.label) - rank(b.label));
  const first = ordered.slice(0, 5);
  const additional = ordered.slice(5);
  const rows = list => list.map(item => `<div><dt>${escapeHtml(item.label)}</dt><dd>${escapeHtml(item.text.replace(/(\d+면)(?=출입구)/g,'$1 · ').replace(/\)(?=[가-힣])/g,') '))}</dd></div>`).join('');
  const facts = p.verifiedFacts || {};
  const source = facts.sourceUrl
    ? `<a href="${safeUrl(facts.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(facts.sourceName || '정보 출처')} ↗</a>`
    : escapeHtml(facts.sourceName || '출처 확인 필요');
  return `<section class="info-panel verified-facts-panel detail-quick-facts"><h2>방문 안내</h2><dl class="comfort-list detail-fact-list">${rows(first)}</dl>${additional.length ? `<details class="detail-more-facts"><summary>상세 정보 보기 (${additional.length}건)</summary><dl class="comfort-list detail-fact-list">${rows(additional)}</dl></details>` : ''}<p class="detail-source">확인 ${escapeHtml(facts.verifiedAt || '날짜 미상')} · ${source}</p></section>`;
}

function comfortEvidencePanel(p) {
  const known = Object.entries(COMFORT_LABELS).filter(([key]) => {
    const f = p.comfort?.[key];
    return f && f.value !== 'unknown' && f.sourceUrl && f.verifiedAt;
  });
  if (!known.length) {
    return `<details class="info-panel comfort-pending-panel detail-expand-panel"><summary>${icon('leaf')} 방문 편의시설 <small>확인 필요</small></summary><p class="small-text">편안함 정보는 확인된 것만 표시합니다. 주차·걷기 부담·계단·좌석처럼 현장 상황은 추측하지 않으며, 방문 전 최신 정보를 확인해 주세요.</p></details>`;
  }
  return `<details class="info-panel detail-expand-panel"><summary>${icon('leaf')} 방문 편의시설</summary><dl class="comfort-list">${known.map(([key, label]) => { const f = p.comfort[key]; return `<div><dt>${escapeHtml(label)}</dt><dd>${comfortText(key, f.value)}<small>${escapeHtml(f.note || '')} · 확인 ${escapeHtml(f.verifiedAt)} <a href="${safeUrl(f.sourceUrl)}" target="_blank" rel="noopener noreferrer">근거 보기 ↗</a></small></dd></div>`; }).join('')}</dl><p class="small-text">방문 전 현장 상황은 다시 확인해 주세요.</p></details>`;
}

// API에서 생성된 지역/유형 소개와 확인 필요 안내는 장소 고유 설명이 아닙니다.
export function meaningfulDescription(p) {
  const raw = String(p.shortDescription || '').trim();
  const template = `${p.region}의 ${p.category} 장소입니다.`;
  const withoutTemplate = raw.startsWith(template) ? raw.slice(template.length).trim() : raw;
  return withoutTemplate.replace(/(?:^|\s)편안함 관련 정보는 추가 확인이 필요합니다\.?\s*$/u, '').trim();
}

export function card(p, saved = false, filters, rhythm) {
  const badges = Object.entries(p.comfort).filter(([, f]) => f.value === 'good' && f.sourceUrl && f.verifiedAt).slice(0, 3);
  const factBadges = factBadgeMarkup(p);
  const reasons = rhythm?.reasons || recommendationReasons(p, filters);
  const activity = rhythm ? ACTIVITIES[rhythm.activityType] : null;
  const factCount = verifiedFactCount(p);
  const description = meaningfulDescription(p);
  const reasonMarkup = reasons.length
    ? `<div class="recommendation-reason">${icon('check')}<div><span class="reason-label">오늘 선택과 맞는 이유</span><p class="reason-text">${reasons.map(escapeHtml).join(' · ')}</p></div></div>`
    : '';
  const factSummary = factCount
    ? `<span class="verified-summary">${icon('check')} 이용정보 ${factCount}가지 확인</span>`
    : '<span class="verified-summary is-pending">추가 정보 확인 중</span>';
  const detailLink = `<a href="${placeUrl(p)}" aria-label="${escapeHtml(p.name)} 자세히 보기">자세히 보기 ${icon('arrow')}</a>`;
  const rhythmActions = rhythm ? `<div class="rhythm-card-actions"><a class="button primary full card-detail-cta" href="${placeUrl(p)}">장소 자세히 보기 ${icon('arrow')}</a><button type="button" class="button secondary" data-save="${escapeHtml(p.id)}" aria-pressed="${saved}">${icon('heart')} ${saved ? '저장됨' : '저장하기'}</button><button type="button" class="button secondary" data-share="${escapeHtml(p.id)}">↗ 공유하기</button><button type="button" class="button companion-interest-cta full" data-companion-interest="${escapeHtml(p.id)}">${icon('people')} 동행이 있으면 좋겠어요</button></div>` : '';
  return `<article class="place-card"><div class="card-image"><a href="${placeUrl(p)}" tabindex="-1" aria-hidden="true"><img src="${safeUrl(p.image) || '/assets/garden.svg'}" alt="" loading="lazy" width="800" height="520"></a>${p.isDemo ? '<span class="demo-badge">DEMO SAMPLE</span>' : ''}<button class="save-icon ${saved ? 'is-saved' : ''}" data-save="${escapeHtml(p.id)}" aria-label="${escapeHtml(p.name)} 저장" aria-pressed="${saved}">${icon('heart')}</button></div><div class="card-body"><div class="card-meta-row"><p class="eyebrow">${escapeHtml(p.region)} <span>·</span> ${escapeHtml(p.category)}</p>${factSummary}</div>${activity ? `<p class="rhythm-activity tone-${activity[2]}"><span class="choice-icon">${icon(activity[1])}</span>${rhythm?.fallbackActivity ? '유사 추천' : '오늘의 리듬'} · ${escapeHtml(activity[0])}</p>` : ''}<h3><a href="${placeUrl(p)}">${escapeHtml(p.name)}</a></h3>${scoreMarkup(p)}${reasonMarkup}${description ? `<p class="card-description">${escapeHtml(description)}</p>` : ''}<div class="comfort-tags">${badges.length ? badges.map(([k, f]) => `<span>${icon('check')}${comfortText(k, f.value)}</span>`).join('') : factBadges || '<span>주차 · 보행 · 화장실 정보 확인 중</span>'}</div><div class="card-bottom">${factSummary}${rhythm ? '' : detailLink}</div>${rhythmActions}</div></article>`;
}

export function savedCard(p) {
  return `<article class="n58-saved-card"><div class="n58-saved-photo"><a href="${placeUrl(p)}" aria-label="${escapeHtml(p.name)} 자세히 보기"><img src="${safeUrl(p.image) || '/assets/garden.svg'}" alt="" loading="lazy" width="800" height="520"></a><button type="button" class="save-icon is-saved" data-save="${escapeHtml(p.id)}" aria-label="${escapeHtml(p.name)} 저장 해제" aria-pressed="true">${icon('heart')}</button></div><div class="n58-saved-copy"><h2><a href="${placeUrl(p)}">${escapeHtml(p.name)}</a></h2><p>${escapeHtml(p.region)} · ${escapeHtml(p.category)}</p><a class="n58-saved-detail" href="${placeUrl(p)}">장소 정보 ${icon('arrow')}</a></div></article>`;
}

export function detailMarkup(p) {
  const activityArt = p.category === "맛집" ? "eat" : p.category === "여행" ? "travel" : (p.intentTags || []).includes("hike") ? "hike" : p.category === "나들이" ? "outing" : null;
  const comfort = calculateComfort(p.comfort);
  const description = meaningfulDescription(p);
  const factCount = verifiedFactCount(p);
  const mapUrl = `https://map.naver.com/p/search/${encodeURIComponent(p.address + ' ' + p.name)}`;
  const mapButton = p.isDemo ? '' : `<a class="button secondary detail-map-link" aria-label="지도에서 위치 보기" href="${mapUrl}" target="_blank" rel="noopener noreferrer">${icon('pin')} 지도 보기 ↗</a>`;
  const scorePanel = comfort.score === null
    ? `<details class="info-panel detail-expand-panel detail-score-note"><summary>편안함 평가 기준</summary><p class="small-text">편안함 점수는 확인 근거 40% 이상일 때 표시합니다. ${factCount}건의 방문정보 확인은 편안함 평가와 별개입니다.</p></details>`
    : `<section class="info-panel detail-comfort-score"><h2>정보 기반 편안함 ${comfort.score}점</h2><p class="small-text">정보 신뢰도 ${escapeHtml(comfort.confidence)} · 확인 비중 ${Math.round(comfort.coverage * 100)}%. 이용자 별점이 아닙니다.</p></section>`;
  const sourcePanel = `<details class="info-panel detail-expand-panel detail-source-panel"><summary>주소 및 정보 출처</summary><dl class="comfort-list"><div><dt>주소</dt><dd>${escapeHtml(p.address)}</dd></div>${p.priceRange && !/^(확인 전|미확인)$/.test(p.priceRange) ? `<div><dt>가격대</dt><dd>${escapeHtml(p.priceRange)}</dd></div>` : ''}<div><dt>최근 정보 확인</dt><dd>${escapeHtml(p.lastVerifiedAt || '아직 확인 전')}</dd></div><div><dt>출처</dt><dd>${p.sourceUrl ? `<a href="${safeUrl(p.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.sourceName || '원문 확인')} ↗</a>` : escapeHtml(p.sourceName || '출처 확인 전')}</dd></div></dl></details>`;
  return `<nav class="breadcrumbs" aria-label="현재 위치"><a class="n94-detail-back" href="/#n16-invites" aria-label="장소 목록으로 돌아가기"><span aria-hidden="true">‹</span> 장소 목록</a><span>/</span><a href="/?category=${encodeURIComponent(p.category)}">${escapeHtml(p.category)}</a></nav><div class="detail-layout detail-stream"><div class="detail-content"><div class="detail-image"><img src="${safeUrl(p.image) || '/assets/garden.svg'}" alt="${escapeHtml(p.imageAlt || p.name)}" width="800" height="520">${p.isDemo ? '<span class="demo-badge">DEMO SAMPLE · 가상 장소</span>' : ''}</div><section class="detail-intro"><p class="eyebrow">${escapeHtml(p.region)} · ${escapeHtml(p.category)}</p><h1>${escapeHtml(p.name)}</h1><p class="detail-address">${escapeHtml(p.address)}</p>${visitFactsMarkup(p,3,true)}<div class="detail-actions-bottom n58-detail-quick-actions">${mapButton}<button type="button" class="button secondary" data-save="${escapeHtml(p.id)}" aria-pressed="false">${icon('heart')} 저장</button><button type="button" class="button secondary" id="share-place">↗ 공유하기</button></div>${p.isDemo ? '<p class="notice">개발 테스트용 가상 장소입니다. 실제 방문 정보로 사용하지 마세요.</p>' : ''}</section><section id="companion" class="detail-companion-panel n13-detail-companion" aria-labelledby="n13-companion-heading"><div class="n13-detail-companion-top"><img class="n58-detail-art" src="${activityArt ? `/assets/v93/${activityArt}.webp` : "/assets/v59/together.webp"}" width="64" height="64" alt=""><div><h2 id="n13-companion-heading">이곳, 같이 가보고 싶으세요?</h2><p>함께 가고 싶은 장소를 알려주세요.</p></div></div><button type="button" class="button companion-interest-cta" id="companion-open">여기, 같이 가보고 싶어요 ${icon('arrow')}</button><p class="small-text">무료 관심 등록 · 참가 신청 및 예약 아님</p></section>${description ? `<section class="n94-place-description"><h2>장소 소개</h2><p>${escapeHtml(description)}</p></section>` : ''}${verifiedFactsPanel(p)}${comfortEvidencePanel(p)}${sourcePanel}${scorePanel}</div></div>`;
}


