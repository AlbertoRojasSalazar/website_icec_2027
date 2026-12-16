/**
 * IFIP ICEC 2027 — Dynamic JSON Data Renderer
 * Single source of truth for dates (data/dates.json), global under-construction banner,
 * Home lists, Call for Papers (cfp.json), Submission Guidelines (submission.json),
 * Committees, and Program Schedule. Pure ES6, zero build dependencies.
 */

import { escapeHTML, loadSiteConfig } from './components.js';

let datesPromise = null;

async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Unable to load ${url} (HTTP ${response.status})`);
  }
  return response.json();
}

function loadDatesData() {
  if (!datesPromise) {
    datesPromise = fetchJSON('data/dates.json');
  }
  return datesPromise;
}

function renderError(container, message) {
  container.innerHTML = `
    <div class="data-error" role="alert">
      Could not load data (${escapeHTML(message)}). Serve the site over HTTP (e.g. <code>python3 -m http.server 8000</code>).
    </div>
  `;
}

function escapeWithVSI(text) {
  return escapeHTML(text).replaceAll(
    'VSI: ENTCOM_ICEC 2027',
    '<code class="vsi-highlight">VSI: ENTCOM_ICEC 2027</code>'
  );
}

/* ==========================================================================
   Date Parsing & Formatting Helpers (AoE 23:59 UTC-12 + Manual Override)
   ========================================================================== */
const MONTH_MAP = {
  january: 0, jan: 0,
  february: 1, feb: 1,
  march: 2, mar: 2,
  april: 3, apr: 3,
  may: 4,
  june: 5, jun: 5,
  july: 6, jul: 6,
  august: 7, aug: 7,
  september: 8, sep: 8, sept: 8,
  october: 9, oct: 9,
  november: 10, nov: 10,
  december: 11, dec: 11
};

function parseDeadlineAoE(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const cleaned = dateStr.trim();

  // ISO format: YYYY-MM-DD
  let m = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1, 11, 59, 59);
  }

  // Day(-Day) Month Year: "15 January 2027" or "26–29 October 2027"
  m = cleaned.match(/^(?:\d{1,2}\s*[–-]\s*)?(\d{1,2})\s+([A-Za-z]+)\.?,?\s+(\d{4})$/);
  if (m) {
    const month = MONTH_MAP[m[2].toLowerCase()];
    if (month !== undefined) {
      return Date.UTC(Number(m[3]), month, Number(m[1]) + 1, 11, 59, 59);
    }
  }

  // Month Day(-Day), Year: "February 1, 2027" or "October 26–29, 2027"
  m = cleaned.match(/^([A-Za-z]+)\.?\s+(?:\d{1,2}\s*[–-]\s*)?(\d{1,2}),?\s+(\d{4})$/);
  if (m) {
    const month = MONTH_MAP[m[1].toLowerCase()];
    if (month !== undefined) {
      return Date.UTC(Number(m[3]), month, Number(m[2]) + 1, 11, 59, 59);
    }
  }

  return null;
}

function isDateItemPassed(item) {
  if (!item) return false;
  if (typeof item.passed === 'boolean') return item.passed;
  const effectiveDate = item.extendedDate || item.originalDate;
  const expiresAt = parseDeadlineAoE(effectiveDate);
  if (expiresAt === null) return false;
  return Date.now() > expiresAt;
}

function formatDateValueHTML(item) {
  if (!item) return '<span class="text-muted">TBA</span>';
  const isExtended = Boolean(item.extendedDate);
  const isPassed = isDateItemPassed(item);

  if (isPassed) {
    const finalDate = isExtended ? item.extendedDate : item.originalDate;
    return `<span class="date-passed">${escapeHTML(finalDate)}</span>`;
  }

  if (isExtended) {
    return `
      <span class="date-struck">${escapeHTML(item.originalDate)}</span>
      <span class="date-extended">${escapeHTML(item.extendedDate)}</span>
      <span class="tag tag--extended">Extended</span>
    `;
  }

  return escapeHTML(item.originalDate);
}

/**
 * Builds a compact 3-row Important Dates table for a specific track ID from data/dates.json.
 */
function buildTrackDatesTableHTML(trackDates, timezoneNote) {
  if (!trackDates) {
    return '<p class="text-muted mb-0"><small>Important dates for this track will be announced soon.</small></p>';
  }

  const isNonProceedingsOnly = !trackDates.cameraReadyDate && !trackDates.finalNotificationDate;
  const rows = [];

  if (trackDates.submissionDeadline) {
    rows.push({
      label: isNonProceedingsOnly
        ? 'Submission Deadline (Not Included in Proceedings)'
        : 'Submission Deadline',
      data: trackDates.submissionDeadline
    });
  }

  if (trackDates.proceedingsDeadline) {
    rows.push({
      label: 'Optional Proceedings Paper Deadline (LNCS)',
      data: trackDates.proceedingsDeadline
    });
  }

  if (trackDates.firstNotificationDate) {
    rows.push({ label: 'First Notification', data: trackDates.firstNotificationDate });
  }

  if (trackDates.rebuttalDate) {
    rows.push({
      label: 'Revision and Rebuttal Deadline',
      data: trackDates.rebuttalDate
    });
  }

  if (trackDates.finalNotificationDate) {
    rows.push({ label: 'Final (Second) Notification', data: trackDates.finalNotificationDate });
  }

  if (trackDates.notificationDate) {
    rows.push({ label: 'Notification to Authors', data: trackDates.notificationDate });
  }

  if (trackDates.cameraReadyDate) {
    rows.push({ label: 'Camera-Ready Deadline', data: trackDates.cameraReadyDate });
  }

  if (trackDates.lateSubmissionDeadline) {
    rows.push({
      label: 'Late Submission Deadline (Not in Proceedings)',
      data: trackDates.lateSubmissionDeadline
    });
  }

  if (trackDates.lateNotificationDate) {
    rows.push({
      label: 'Late Submissions Notification',
      data: trackDates.lateNotificationDate
    });
  }

  const rowsHTML = rows
    .map(({ label, data }) => {
      const passedClass = isDateItemPassed(data) ? ' class="track-dates__row--passed"' : '';
      return `
        <tr${passedClass}>
          <th scope="row">${escapeHTML(label)}</th>
          <td>${formatDateValueHTML(data)}</td>
        </tr>
      `;
    })
    .join('');

  return `
    <div class="track-dates">
      <div class="track-dates__header">
        <span class="track-dates__title">Important Dates</span>
      </div>
      <table class="track-dates-table">
        <tbody>${rowsHTML}</tbody>
      </table>
      ${timezoneNote ? `<p class="track-dates__tz">${escapeHTML(timezoneNote)}</p>` : ''}
    </div>
  `;
}

/* ==========================================================================
   Global Under-Construction Notice Banner (from data/dates.json)
   ========================================================================== */
async function renderUnderConstructionBanner() {
  try {
    const data = await loadDatesData();
    const notice = data.underConstructionNotice;
    if (!notice || !notice.enabled) return;
    if (document.getElementById('global-construction-banner')) return;

    const banner = document.createElement('div');
    banner.id = 'global-construction-banner';
    banner.className = 'construction-banner';
    banner.setAttribute('role', 'status');
    banner.innerHTML = `
      <div class="container construction-banner__inner">
        ${notice.label ? `<span class="construction-banner__badge">${escapeHTML(notice.label)}</span>` : ''}
        <span>${escapeHTML(notice.message)}</span>
      </div>
    `;

    const siteHeader = document.querySelector('site-header');
    if (siteHeader) {
      siteHeader.insertAdjacentElement('afterend', banner);
    } else {
      document.body.prepend(banner);
    }
  } catch (err) {
    console.warn('Could not load underConstructionNotice:', err);
  }
}

/* ==========================================================================
   Anchor Scroll & Sticky Sidebar Scroll-Spy Helpers
   ========================================================================== */
function scrollToHashTarget() {
  const hash = window.location.hash;
  if (!hash || hash.length <= 1) return;
  const target = document.getElementById(decodeURIComponent(hash.slice(1)));
  if (target) {
    requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
  }
}

function setupScrollSpy(tocContainer) {
  if (!tocContainer || !('IntersectionObserver' in window)) return;
  const links = Array.from(tocContainer.querySelectorAll('a[href^="#"]'));
  if (links.length === 0) return;

  const sections = links
    .map((link) => document.getElementById(link.getAttribute('href').slice(1)))
    .filter(Boolean);

  if (sections.length === 0) return;

  const setActive = (id) => {
    links.forEach((link) => {
      const matches = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('is-active', matches);
      if (matches) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length > 0) {
        setActive(visible[0].target.id);
      }
    },
    { rootMargin: '-18% 0px -65% 0px', threshold: 0 }
  );

  sections.forEach((sec) => observer.observe(sec));
}

/* ==========================================================================
   Hydrate Global Conference Fields ([data-site-field])
   ========================================================================== */
async function hydrateSiteFields() {
  const els = document.querySelectorAll('[data-site-field]');
  if (els.length === 0) return;

  const config = await loadSiteConfig();
  const conf = config.conference || {};

  els.forEach((el) => {
    const key = el.dataset.siteField;
    if (key in conf) {
      if (el.tagName === 'A' && key === 'contactEmail') {
        el.href = `mailto:${conf.contactEmail}`;
        el.textContent = conf.contactEmail;
      } else if (el.tagName === 'A' && key === 'submissionUrl') {
        el.href = conf.submissionUrl;
      } else {
        el.textContent = conf[key];
      }
    }
  });
}

/* ==========================================================================
   Home — Important News (Hidden by default via site-config.json)
   ========================================================================== */
async function renderNews() {
  const section = document.getElementById('news-section');
  const container = document.getElementById('news-container');
  if (!section || !container) return;

  const config = await loadSiteConfig();
  const showNews = Boolean(config.features && config.features.showNewsSection);
  if (!showNews) {
    section.hidden = true;
    return;
  }

  try {
    const data = await fetchJSON('data/news.json');
    const items = data.items || [];
    if (items.length === 0) {
      section.hidden = true;
      return;
    }

    container.innerHTML = `
      <ul class="news-list">
        ${items
        .map(
          (item) => `
              <li class="news-item">
                <div class="news-item__date">${escapeHTML(item.date)}</div>
                <div>
                  <div class="news-item__title">${escapeHTML(item.title)}</div>
                  ${item.summary ? `<p class="news-item__summary">${escapeHTML(item.summary)}</p>` : ''}
                  ${item.link
              ? `<a href="${escapeHTML(item.link)}">${escapeHTML(item.linkLabel || 'Read more')} &rarr;</a>`
              : ''
            }
                </div>
              </li>
            `
        )
        .join('')}
      </ul>
    `;
    section.hidden = false;
  } catch (err) {
    renderError(container, err.message);
  }
}

/* ==========================================================================
   Home — Important Dates Summary (Read directly from unified data/dates.json)
   ========================================================================== */
async function renderImportantDates() {
  const container = document.getElementById('dates-container');
  if (!container) return;

  try {
    const data = await loadDatesData();
    const tracks = data.tracks || {};

    const renderRow = (entry) => {
      const isPassed = isDateItemPassed(entry.dateObj);
      const rowClasses = [
        'dates-row',
        entry.isConferenceDate && !isPassed ? 'dates-row--highlight' : '',
        isPassed ? 'dates-row--passed' : ''
      ]
        .filter(Boolean)
        .join(' ');

      const titleHTML = entry.href
        ? `<a href="${escapeHTML(entry.href)}" class="dates-row__title dates-row__link">${escapeHTML(entry.label)}</a>`
        : `<span class="dates-row__title">${escapeHTML(entry.label)}</span>`;

      return `
        <li class="${rowClasses}">
          <div class="dates-row__date">${formatDateValueHTML(entry.dateObj)}</div>
          <div>
            ${titleHTML}
            ${entry.note ? `<span class="dates-row__note">${escapeHTML(entry.note)}</span>` : ''}
          </div>
        </li>
      `;
    };

    let contentHTML = '';

    if (Array.isArray(data.homeGroups) && data.homeGroups.length > 0) {
      contentHTML = data.homeGroups
        .map((group) => {
          const groupRows = (group.items || [])
            .map((item) => {
              const track = tracks[item.trackId];
              const dateObj = track ? track[item.field] : null;
              if (!dateObj) return '';
              return renderRow({
                label: item.label,
                href: `cfp.html#${item.trackId}`,
                dateObj,
                isConferenceDate: false,
                note: null
              });
            })
            .filter(Boolean)
            .join('');

          return `
            <div class="dates-group">
              <h3 class="dates-group__title">${escapeHTML(group.title)}</h3>
              <ul class="dates-list">${groupRows}</ul>
            </div>
          `;
        })
        .join('');

      if (data.conference) {
        contentHTML += `
          <div class="dates-group">
            <h3 class="dates-group__title">Conference</h3>
            <ul class="dates-list">
              ${renderRow({
                label: data.conference.label,
                href: null,
                dateObj: data.conference,
                isConferenceDate: true,
                note: data.conference.note || null
              })}
            </ul>
          </div>
        `;
      }
    } else {
      const order = Array.isArray(data.homeDisplayOrder)
        ? data.homeDisplayOrder
        : Object.keys(tracks);
      const summaryItems = [];
      order.forEach((trackId) => {
        const track = tracks[trackId];
        if (!track || !track.submissionDeadline) return;
        summaryItems.push({
          label: track.homeSummaryLabel || `${track.label} Submission Deadline`,
          href: `cfp.html#${trackId}`,
          dateObj: track.submissionDeadline,
          isConferenceDate: false,
          note: null
        });
      });
      if (data.conference) {
        summaryItems.push({
          label: data.conference.label,
          href: null,
          dateObj: data.conference,
          isConferenceDate: true,
          note: data.conference.note || null
        });
      }
      contentHTML = `<ul class="dates-list">${summaryItems.map(renderRow).join('')}</ul>`;
    }

    container.innerHTML = `
      ${contentHTML}
      ${data.timezoneNote ? `<p class="dates-tz">${escapeHTML(data.timezoneNote)}</p>` : ''}
    `;
  } catch (err) {
    renderError(container, err.message);
  }
}

/* ==========================================================================
   Home — Sponsors
   ========================================================================== */
async function renderSponsors() {
  const container = document.getElementById('sponsors-container');
  if (!container) return;

  try {
    const data = await fetchJSON('data/sponsors.json');
    const sponsors = data.sponsors || [];

    const logosHTML = sponsors
      .map((s) => {
        const img = `<img src="${escapeHTML(s.logo)}" alt="${escapeHTML(s.name)}" height="64" />`;
        if (s.url && s.url !== '#') {
          return `<a class="sponsor-slot" href="${escapeHTML(s.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHTML(s.name)}">${img}</a>`;
        }
        return `<div class="sponsor-slot" title="${escapeHTML(s.name)}">${img}</div>`;
      })
      .join('');

    container.innerHTML = `
      ${data.intro ? `<p class="text-muted mb-2">${escapeHTML(data.intro)}</p>` : ''}
      <div class="sponsors-grid">${logosHTML}</div>
    `;
  } catch (err) {
    renderError(container, err.message);
  }
}

/* ==========================================================================
   Call for Papers (cfp.html) — Intro, Topics, 7 Tracks + Crossed Dates
   ========================================================================== */
async function renderCFP() {
  const introEl = document.getElementById('cfp-intro-container');
  const topicsEl = document.getElementById('cfp-topics-container');
  const tracksEl = document.getElementById('cfp-tracks-container');
  const tocEl = document.getElementById('cfp-toc');

  if (!introEl && !topicsEl && !tracksEl) return;

  try {
    const [cfpData, datesData, subData] = await Promise.all([
      fetchJSON('data/cfp.json'),
      loadDatesData(),
      fetchJSON('data/submission.json').catch(() => null)
    ]);

    const portalsList = (subData && subData.generalPolicies && subData.generalPolicies.portals) || [];
    const journalPortal = portalsList.find((p) => p.id === 'journal-portal') || null;
    const conferencePortal = portalsList.find((p) => p.id === 'conference-portal') || null;

    if (introEl && cfpData.introduction) {
      const extraParas = (cfpData.introduction.paragraphs || [])
        .map((p) => `<p class="mb-0">${escapeHTML(p)}</p>`)
        .join('');
      introEl.innerHTML = `
        <p class="lead">${escapeHTML(cfpData.introduction.lead)}</p>
        ${extraParas}
      `;
    }

    if (topicsEl && Array.isArray(cfpData.topicGroups)) {
      const topicsHTML = cfpData.topicGroups
        .map((group) => {
          const items = (group.topics || []).map((t) => `<li>${escapeHTML(t)}</li>`).join('');
          return `
            <div class="topic-group">
              <h3>${escapeHTML(group.title)}</h3>
              <ul>${items}</ul>
            </div>
          `;
        })
        .join('');
      topicsEl.innerHTML = `<div class="grid-2">${topicsHTML}</div>`;
    }

    const tracks = Array.isArray(cfpData.tracks) ? cfpData.tracks : [];

    if (tracksEl) {
      const trackDatesMap = datesData.tracks || {};
      tracksEl.innerHTML = tracks
        .map((track) => {
          const detailsHTML =
            Array.isArray(track.details) && track.details.length > 0
              ? `<ul class="track-section__bullets">${track.details
                .map((d) => `<li>${escapeWithVSI(d)}</li>`)
                .join('')}</ul>`
              : '';

          const guestEditorsHTML =
            Array.isArray(track.guestEditors) && track.guestEditors.length > 0
              ? `
                <div class="track-editors">
                  <strong>Guest Editors:</strong>
                  ${track.guestEditors.map((e) => escapeHTML(e)).join(' · ')}
                </div>
              `
              : '';

          const extLinksHTML =
            Array.isArray(track.externalLinks) && track.externalLinks.length > 0
              ? `
                <div class="track-ext-links">
                  ${track.externalLinks
                    .map(
                      (l) =>
                        `<a href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)} &nearr;</a>`
                    )
                    .join('')}
                </div>
              `
              : '';

          const datesTableHTML = buildTrackDatesTableHTML(
            trackDatesMap[track.id],
            datesData.timezoneNote
          );

          const portalForTrack = track.id === 'journal-track' ? journalPortal : conferencePortal;
          const isPortalLive = Boolean(portalForTrack && portalForTrack.url && portalForTrack.url.startsWith('http'));
          const submitBtnHTML = isPortalLive
            ? `<a href="${escapeHTML(portalForTrack.url)}" target="_blank" rel="noopener noreferrer" class="btn btn--portal">${escapeHTML(portalForTrack.buttonLabel || 'Submit Now')} &nearr;</a>`
            : '';

          return `
            <article id="${escapeHTML(track.id)}" class="track-section" aria-labelledby="heading-${escapeHTML(track.id)}">
              <div class="track-section__meta">
                ${track.venueBadge ? `<span class="tag tag--teal">${escapeHTML(track.venueBadge)}</span>` : ''}
                ${track.reviewBadge ? `<span class="tag tag--extended">${escapeHTML(track.reviewBadge)}</span>` : ''}
              </div>
              <h3 id="heading-${escapeHTML(track.id)}" class="track-section__title">${escapeHTML(track.name)}</h3>
              <p class="track-section__summary">${escapeHTML(track.summary)}</p>
              ${detailsHTML}
              ${track.closingNote ? `<p class="track-section__summary">${escapeHTML(track.closingNote)}</p>` : ''}
              ${guestEditorsHTML}
              ${extLinksHTML}
              ${datesTableHTML}
              <div class="track-section__footer">
                ${submitBtnHTML}
                <a href="submission.html#${escapeHTML(track.id)}" class="btn btn--soft-blue">
                  Submission Guidelines for ${escapeHTML(track.name)} &rarr;
                </a>
              </div>
            </article>
          `;
        })
        .join('');
    }

    if (tocEl) {
      const trackLinks = tracks
        .map(
          (t) => `<li><a href="#${escapeHTML(t.id)}" class="doc-toc__sublink">${escapeHTML(t.name)}</a></li>`
        )
        .join('');

      tocEl.innerHTML = `
        <div class="doc-toc__heading">On this page</div>
        <ul class="doc-toc__list">
          <li><a href="#introduction" class="doc-toc__link">Aims and Scope</a></li>
          <li><a href="#topics" class="doc-toc__link">Topics of Interest</a></li>
          <li>
            <a href="#tracks" class="doc-toc__link">Contribution Tracks</a>
            <ul class="doc-toc__sublist">${trackLinks}</ul>
          </li>
        </ul>
      `;
      setupScrollSpy(tocEl);
    }

    scrollToHashTarget();
  } catch (err) {
    [introEl, topicsEl, tracksEl].forEach((el) => {
      if (el) renderError(el, err.message);
    });
  }
}

/* ==========================================================================
   Submission Guidelines (submission.html) — General + 7 Tracks + Crossed Dates
   ========================================================================== */
async function renderSubmission() {
  const generalEl = document.getElementById('submission-general-container');
  const tracksEl = document.getElementById('submission-tracks-container');
  const tocEl = document.getElementById('submission-toc');

  if (!generalEl && !tracksEl) return;

  try {
    const [subData, datesData] = await Promise.all([
      fetchJSON('data/submission.json'),
      loadDatesData()
    ]);

    const portals = (subData.generalPolicies && subData.generalPolicies.portals) || [];
    const conferencePortal = portals.find((p) => p.id === 'conference-portal') || null;

    if (generalEl && subData.generalPolicies) {
      const ethics = subData.generalPolicies.ethicsAndAI || [];

      const portalsHTML = portals
        .map((p) => {
          const isExternal = Boolean(p.url && p.url.startsWith('http'));
          const cardClass = isExternal ? 'portal-card portal-card--active' : 'portal-card portal-card--pending';
          const tagClass = isExternal ? 'tag tag--teal' : 'tag tag--provisional';
          const ctaHTML = isExternal
            ? `<a href="${escapeHTML(p.url)}" target="_blank" rel="noopener noreferrer" class="btn btn--portal portal-card__cta">${escapeHTML(p.buttonLabel || 'Open Submission Portal')} &nearr;</a>`
            : `<span class="btn btn--portal-pending portal-card__cta" aria-disabled="true">${escapeHTML(p.buttonLabel || 'Submission Portal')} — ${escapeHTML(p.status || 'TBA')}</span>`;

          return `
            <div class="${cardClass}">
              <div>
                <div class="portal-card__header">
                  <strong>${escapeHTML(p.name)}</strong>
                  <span class="${tagClass}">${escapeHTML(p.status)}</span>
                </div>
                <p class="text-muted portal-card__note">${escapeWithVSI(p.note)}</p>
              </div>
              <div class="portal-card__actions">
                ${ctaHTML}
              </div>
            </div>
          `;
        })
        .join('');

      const ethicsHTML = ethics
        .map(
          (item) => `
            <li>
              <strong>${escapeHTML(item.title)}:</strong> ${escapeHTML(item.text)}
            </li>
          `
        )
        .join('');

      generalEl.innerHTML = `
        <div class="portal-grid mb-2">${portalsHTML}</div>
        <h3>Publication, Ethics &amp; Submission Policies</h3>
        <ul class="mb-0">${ethicsHTML}</ul>
      `;
    }

    const tracks = Array.isArray(subData.tracks) ? subData.tracks : [];

    if (tracksEl) {
      const trackDatesMap = datesData.tracks || {};
      tracksEl.innerHTML = tracks
        .map((track) => {
          const datesTableHTML = buildTrackDatesTableHTML(
            trackDatesMap[track.id],
            datesData.timezoneNote
          );

          const templateLinkHTML = track.templateUrl
            ? `<div class="mt-1"><a href="${escapeHTML(track.templateUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(track.templateLabel || 'Official Template')} &nearr;</a></div>`
            : '';

          const portalRowHTML = track.portalUrl
            ? `
              <div class="spec-list__row">
                <dt>Submission Portal</dt>
                <dd>
                  <a href="${escapeHTML(track.portalUrl)}" target="_blank" rel="noopener noreferrer">
                    ${escapeHTML(track.portalLabel || track.portalUrl)} &nearr;
                  </a>
                </dd>
              </div>
            `
            : '';

          const specialIssueRowHTML = track.specialIssue
            ? `
              <div class="spec-list__row">
                <dt>Special Issue</dt>
                <dd>${escapeWithVSI(track.specialIssue)}</dd>
              </div>
            `
            : '';

          const extraLinksRowHTML =
            Array.isArray(track.extraLinks) && track.extraLinks.length > 0
              ? `
                <div class="spec-list__row">
                  <dt>Official Links</dt>
                  <dd>
                    <ul class="spec-links-list">
                      ${track.extraLinks
                        .map(
                          (l) =>
                            `<li><a href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)} &nearr;</a></li>`
                        )
                        .join('')}
                    </ul>
                  </dd>
                </div>
              `
              : '';

          const guestEditorsRowHTML =
            Array.isArray(track.guestEditors) && track.guestEditors.length > 0
              ? `
                <div class="spec-list__row">
                  <dt>Guest Editors</dt>
                  <dd>${track.guestEditors.map((e) => escapeHTML(e)).join('<br />')}</dd>
                </div>
              `
              : '';

          const outcomesHTML =
            Array.isArray(track.reviewOutcomes) && track.reviewOutcomes.length > 0
              ? `
                <div class="outcomes-box">
                  <h4 class="outcomes-box__title">Peer Review Outcomes</h4>
                  ${track.reviewOutcomesIntro ? `<p class="outcomes-box__intro">${escapeHTML(track.reviewOutcomesIntro)}</p>` : ''}
                  <ol class="outcomes-list">
                    ${track.reviewOutcomes
                .map(
                  (o) => `
                          <li>
                            <strong>${escapeHTML(o.label)}:</strong> ${escapeHTML(o.text)}
                          </li>
                        `
                )
                .join('')}
                  </ol>
                  ${track.reviewOutcomesNote ? `<p class="outcomes-box__note">${escapeHTML(track.reviewOutcomesNote)}</p>` : ''}
                </div>
              `
              : '';

          const checklistHTML =
            Array.isArray(track.proposalChecklist) && track.proposalChecklist.length > 0
              ? `
                <div class="outcomes-box">
                  <h4 class="outcomes-box__title">${escapeHTML(track.proposalChecklistTitle || 'Required Proposal Information')}</h4>
                  <ul class="outcomes-list">
                    ${track.proposalChecklist
                .map((item) => `<li>${escapeHTML(item)}</li>`)
                .join('')}
                  </ul>
                </div>
              `
              : '';

          const effectivePortalUrl =
            track.portalUrl && track.portalUrl.startsWith('http')
              ? track.portalUrl
              : conferencePortal && conferencePortal.url && conferencePortal.url.startsWith('http')
                ? conferencePortal.url
                : null;

          const effectivePortalLabel =
            track.portalUrl && track.portalUrl.startsWith('http')
              ? `Submit via Editorial Manager`
              : conferencePortal && conferencePortal.buttonLabel
                ? conferencePortal.buttonLabel
                : 'Submit to Track';

          const trackPortalBtnHTML = effectivePortalUrl
            ? `<a href="${escapeHTML(effectivePortalUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--portal">${escapeHTML(effectivePortalLabel)} &nearr;</a>`
            : `<span class="btn btn--portal-pending" aria-disabled="true">Submission Portal — URL to be added</span>`;

          return `
            <article id="${escapeHTML(track.id)}" class="track-section" aria-labelledby="sub-heading-${escapeHTML(track.id)}">
              <h3 id="sub-heading-${escapeHTML(track.id)}" class="track-section__title">${escapeHTML(track.name)}</h3>
              ${track.overview ? `<p class="track-section__summary">${escapeHTML(track.overview)}</p>` : ''}

              ${outcomesHTML}
              ${checklistHTML}

              <dl class="spec-list">
                <div class="spec-list__row">
                  <dt>Guidelines &amp; Format</dt>
                  <dd>
                    ${escapeHTML(track.format)}
                    ${templateLinkHTML}
                  </dd>
                </div>
                ${portalRowHTML}
                ${specialIssueRowHTML}
                ${extraLinksRowHTML}
                ${guestEditorsRowHTML}
                <div class="spec-list__row">
                  <dt>Page Limit</dt>
                  <dd>${escapeHTML(track.pageLimit)}</dd>
                </div>
                <div class="spec-list__row">
                  <dt>Required Files</dt>
                  <dd>${escapeHTML(track.fileTypes)}</dd>
                </div>
                <div class="spec-list__row">
                  <dt>Review &amp; Anonymisation</dt>
                  <dd>${escapeHTML(track.anonymization)}</dd>
                </div>
              </dl>

              ${track.submissionNote ? `<p class="text-muted mt-1">${escapeHTML(track.submissionNote)}</p>` : ''}

              ${datesTableHTML}

              <div class="track-section__footer track-section__footer--split">
                ${trackPortalBtnHTML}
                <a href="cfp.html#${escapeHTML(track.id)}" class="track-backlink">
                  &larr; View ${escapeHTML(track.name)} in Call for Papers
                </a>
              </div>
            </article>
          `;
        })
        .join('');
    }

    if (tocEl) {
      const trackLinks = tracks
        .map(
          (t) => `<li><a href="#${escapeHTML(t.id)}" class="doc-toc__sublink">${escapeHTML(t.name)}</a></li>`
        )
        .join('');

      tocEl.innerHTML = `
        <div class="doc-toc__heading">On this page</div>
        <ul class="doc-toc__list">
          <li><a href="#general-policies" class="doc-toc__link">General Policies &amp; Portals</a></li>
          <li>
            <a href="#track-guidelines" class="doc-toc__link">Track Guidelines</a>
            <ul class="doc-toc__sublist">${trackLinks}</ul>
          </li>
        </ul>
      `;
      setupScrollSpy(tocEl);
    }

    scrollToHashTarget();
  } catch (err) {
    [generalEl, tracksEl].forEach((el) => {
      if (el) renderError(el, err.message);
    });
  }
}

/* ==========================================================================
   Organization / Committees (committees.html)
   ========================================================================== */
async function renderCommittees() {
  const container = document.getElementById('committees-container');
  if (!container) return;

  try {
    const data = await fetchJSON('data/committees.json');
    const sections = data.sections || [];

    container.innerHTML = sections
      .map((sec) => {
        let bodyHTML = '';

        if (Array.isArray(sec.groups)) {
          bodyHTML = `
            <div class="org-groups">
              ${sec.groups
                .map((group) => {
                  const members = Array.isArray(group.members) ? group.members : [];
                  const listHTML =
                    members.length > 0
                      ? `
                        <ul class="org-member-list">
                          ${members
                            .map(
                              (m) => `
                                <li class="org-member">
                                  <span class="roster-item__name">${escapeHTML(m.name)}</span>
                                  ${m.affiliation ? `<span class="roster-item__affil">${escapeHTML(m.affiliation)}</span>` : ''}
                                </li>
                              `
                            )
                            .join('')}
                        </ul>
                      `
                      : '<p class="org-tba">To be announced</p>';

                  return `
                    <div class="org-group">
                      <h3 class="org-group__role">${escapeHTML(group.role)}</h3>
                      ${listHTML}
                    </div>
                  `;
                })
                .join('')}
            </div>
          `;
        } else {
          const membersHTML = (sec.members || [])
            .map(
              (m) => `
                <li class="roster-item">
                  ${m.role ? `<span class="roster-item__role">${escapeHTML(m.role)}</span>` : ''}
                  <span class="roster-item__name">${escapeHTML(m.name)}</span>
                  <span class="roster-item__affil">${escapeHTML(m.affiliation)}</span>
                </li>
              `
            )
            .join('');
          bodyHTML = `<ul class="roster-grid">${membersHTML}</ul>`;
        }

        return `
          <section class="committee-block" aria-labelledby="sec-${escapeHTML(sec.id)}">
            <h2 id="sec-${escapeHTML(sec.id)}">${escapeHTML(sec.title)}</h2>
            ${sec.note ? `<p class="text-muted mb-2">${escapeHTML(sec.note)}</p>` : ''}
            ${bodyHTML}
          </section>
        `;
      })
      .join('');
  } catch (err) {
    renderError(container, err.message);
  }
}

/* ==========================================================================
   Program & Schedule (program.html)
   ========================================================================== */
async function renderProgram() {
  const container = document.getElementById('program-container');
  if (!container) return;

  try {
    const data = await fetchJSON('data/program.json');
    const days = data.days || [];

    if (days.length === 0) {
      container.innerHTML = '<p class="text-muted">Schedule coming soon.</p>';
      return;
    }

    const tabsHTML = days
      .map(
        (day, idx) => `
          <button
            type="button"
            class="program-tab"
            role="tab"
            id="tab-${escapeHTML(day.id)}"
            aria-controls="panel-${escapeHTML(day.id)}"
            aria-selected="${idx === 0 ? 'true' : 'false'}"
            data-day-index="${idx}"
          >
            <span class="program-tab__day">${escapeHTML(day.label)}</span>
            <span class="program-tab__date">${escapeHTML(day.date)}</span>
          </button>
        `
      )
      .join('');

    const panelsHTML = days
      .map((day, idx) => {
        const rowsHTML = (day.sessions || [])
          .map((session) => {
            const isBreak = session.type === 'break';
            const rowClass = isBreak ? 'schedule-row schedule-row--break' : 'schedule-row';

            const papersHTML =
              Array.isArray(session.items) && session.items.length > 0
                ? `
                  <ul class="schedule-papers">
                    ${session.items
                  .map(
                    (p) => `
                          <li>
                            <strong>${escapeHTML(p.title)}</strong>
                            <span class="schedule-papers__authors">${escapeHTML(p.authors)}</span>
                          </li>
                        `
                  )
                  .join('')}
                  </ul>
                `
                : '';

            return `
              <div class="${rowClass}">
                <div>
                  <span class="schedule-row__time">${escapeHTML(session.time)}</span>
                  ${session.room ? `<span class="schedule-row__room">${escapeHTML(session.room)}</span>` : ''}
                </div>
                <div>
                  <h3 class="schedule-row__title">
                    ${session.badge ? `<span class="tag tag--teal">${escapeHTML(session.badge)}</span> ` : ''}
                    ${escapeHTML(session.title)}
                  </h3>
                  ${session.chair ? `<div class="schedule-row__meta">${escapeHTML(session.chair)}</div>` : ''}
                  ${papersHTML}
                </div>
              </div>
            `;
          })
          .join('');

        return `
          <div
            role="tabpanel"
            id="panel-${escapeHTML(day.id)}"
            aria-labelledby="tab-${escapeHTML(day.id)}"
            ${idx === 0 ? '' : 'hidden'}
          >
            <div class="schedule-list">${rowsHTML}</div>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      ${data.statusMessage ? `<div class="note note--provisional">${escapeHTML(data.statusMessage)}</div>` : ''}
      <div class="program-tabs" role="tablist" aria-label="Conference days">
        ${tabsHTML}
      </div>
      <div>${panelsHTML}</div>
    `;

    const tabButtons = container.querySelectorAll('[role="tab"]');
    const tabPanels = container.querySelectorAll('[role="tabpanel"]');

    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.dayIndex);
        tabButtons.forEach((b, i) => b.setAttribute('aria-selected', String(i === target)));
        tabPanels.forEach((p, i) => {
          p.hidden = i !== target;
        });
      });
    });
  } catch (err) {
    renderError(container, err.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  renderUnderConstructionBanner();
  hydrateSiteFields();
  renderNews();
  renderImportantDates();
  renderSponsors();
  renderCFP();
  renderSubmission();
  renderCommittees();
  renderProgram();
});
