(function () {
  const c = window.CREATOR_CONFIG || {};
  const $ = (selector) => document.querySelector(selector);
  const valid = (value) => {
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) ? url : null;
    } catch {
      return null;
    }
  };
  const videoId = (value) => {
    const url = valid(value);
    if (!url || !/^(www\.)?(youtube\.com|youtu\.be)$/.test(url.hostname)) return '';
    return url.hostname === 'youtu.be'
      ? url.pathname.slice(1).split('/')[0]
      : url.searchParams.get('v') || url.pathname.match(/\/embed\/([^/]+)/)?.[1] || url.pathname.match(/\/shorts\/([^/]+)/)?.[1] || '';
  };
  const isCalendarDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || '');
  const icsDay = (date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('');
  const escapeIcs = (value) => String(value || '').replace(/[\\;,]/g, (match) => `\\${match}`).replace(/\r?\n/g, '\\n');
  const fileSlug = (value) => String(value || 'motaung-release').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const setupCalendar = (release) => {
    const button = $('[data-calendar-button]');
    if (!button) return;

    const ready = Boolean(release.dateConfirmed) && isCalendarDate(release.calendarDate);
    button.hidden = false;
    button.disabled = !ready;
    if (!ready) return;

    const [year, month, day] = release.calendarDate.split('-').map(Number);
    const start = new Date(year, month - 1, day);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    const title = release.songTitle || 'Motaung release';
    const description = release.description || 'New music from Motaung.';
    const startDay = icsDay(start);
    const endDay = icsDay(end);
    const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${startDay}/${endDay}&details=${encodeURIComponent(description)}`;
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Motaung//Release Calendar//EN',
      'BEGIN:VEVENT',
      `UID:motaung-${release.calendarDate}@motaung`,
      'DTSTAMP:20260101T000000Z',
      `DTSTART;VALUE=DATE:${startDay}`,
      `DTEND;VALUE=DATE:${endDay}`,
      `SUMMARY:${escapeIcs(title)}`,
      `DESCRIPTION:${escapeIcs(description)}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const filename = `${fileSlug(title)}.ics`;
    const userAgent = navigator.userAgent;
    const isAndroid = /Android/i.test(userAgent);
    const isIOS = /iPad|iPhone|iPod/.test(userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isMobile = isAndroid || isIOS || /Mobile/i.test(userAgent);

    const openIcs = () => {
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      if (isIOS) {
        window.location.href = url;
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        return;
      }
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    button.addEventListener('click', async () => {
      if (isAndroid) {
        window.location.href = googleCalendarUrl;
        return;
      }

      if (isMobile && typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
        const file = new File([ics], filename, { type: 'text/calendar' });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: `Save ${title}`, text: `Add ${title} to your calendar.` });
            return;
          } catch (error) {
            if (error?.name === 'AbortError') return;
          }
        }
      }

      openIcs();
    });
  };

  document.querySelectorAll('[data-creator-name]').forEach((element) => { element.textContent = c.name || 'Motaung'; });
  $('[data-bio]').textContent = c.bio || '';
  document.querySelectorAll('[data-logo]').forEach((element) => {
    if (c.logoImage) {
      element.style.backgroundImage = `url("${c.logoImage}")`;
      element.textContent = '';
      element.style.backgroundSize = 'cover';
    }
  });
  document.querySelectorAll('[data-profile-image]').forEach((element) => {
    if (c.profileImage) {
      element.style.backgroundImage = `url("${c.profileImage}")`;
      element.textContent = '';
    }
  });

  $('[data-featured-title]').textContent = c.featured?.title || 'Your featured video';
  const id = videoId(c.featured?.youtubeUrl);
  const featuredLink = $('[data-featured-link]');
  if (id) {
    $('#video-container').innerHTML = `<iframe title="${c.featured.title || 'Featured YouTube video'}" src="https://www.youtube.com/embed/${id}" loading="lazy" allowfullscreen></iframe>`;
    featuredLink.href = `https://www.youtube.com/watch?v=${id}`;
    featuredLink.target = '_blank';
    featuredLink.rel = 'noopener noreferrer';
  } else {
    featuredLink.classList.add('is-disabled');
  }

  const channel = valid(c.channelUrl);
  if (channel) {
    const channelLink = $('[data-channel-link]');
    channelLink.href = channel.href;
    channelLink.target = '_blank';
    channelLink.rel = 'noopener noreferrer';
  }

  [['data-streaming-apple', c.streaming?.appleMusic], ['data-streaming-spotify', c.streaming?.spotify], ['data-streaming-youtube', c.streaming?.youtubeMusic]].forEach(([attribute, value]) => {
    const element = document.querySelector(`[${attribute}]`);
    const url = valid(value);
    if (!element) return;
    if (url) {
      element.href = url.href;
      element.target = '_blank';
      element.rel = 'noopener noreferrer';
      element.classList.remove('is-disabled');
      element.removeAttribute('aria-disabled');
    } else {
      element.href = '#';
      element.classList.add('is-disabled');
      element.setAttribute('aria-disabled', 'true');
    }
  });

  const release = c.release || {};
  const songTitle = document.querySelector('[data-release-song-title]');
  if (songTitle) songTitle.textContent = release.songTitle || 'To be announced';
  $('[data-release-title]').innerHTML = release.title || 'New music<br><em>on the way.</em>';
  $('[data-release-description]').textContent = release.description || 'A new release is taking shape. Follow the journey and be first to hear it when it lands.';
  $('[data-release-date]').textContent = release.date || 'To be confirmed';
  $('[data-release-format]').textContent = release.format || 'Single / TBA';
  if (release.artwork) {
    const artwork = $('[data-release-art]');
    artwork.style.backgroundImage = `url("${release.artwork}")`;
    artwork.style.backgroundSize = 'cover';
  }
  setupCalendar(release);

  [['data-social-instagram', c.socials?.instagram], ['data-social-tiktok', c.socials?.tiktok]].forEach(([attribute, value]) => {
    const element = document.querySelector(`[${attribute}]`);
    const url = valid(value);
    if (url) {
      element.href = url.href;
      element.target = '_blank';
      element.rel = 'noopener noreferrer';
    } else {
      element.classList.add('is-disabled');
    }
  });

  const email = c.socials?.email || 'hello@example.com';
  $('[data-email-link]').textContent = `${email} ↗`;
  $('[data-email-link]').href = `mailto:${email}`;
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add('is-visible');
  }), { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));
  let last = scrollY;
  window.addEventListener('scroll', () => {
    const now = scrollY;
    document.body.classList.toggle('is-scrolling-down', now > last && now > 90);
    document.body.classList.toggle('is-scrolling-up', now < last);
    last = now;
  }, { passive: true });
})();
