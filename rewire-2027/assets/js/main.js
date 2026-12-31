"use strict";
const cfg = window.REWIRE;
const selected = cfg.meetings.find(x => x.number === cfg.active);
if (!selected?.video || !selected.message || !selected.title || !selected.time || !/^\d{10,15}$/.test(cfg.whatsapp))
    throw Error("Configuration à compléter");
const active = selected;
const $ = (selector) => document.querySelector(selector);
const all = (selector) => document.querySelectorAll(selector);
let lang = 'fr';
try {
    if (localStorage.getItem('rewire-language') === 'ar')
        lang = 'ar';
}
catch { }
const tags = {};
if (cfg.campaignTags)
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
        const val = new URLSearchParams(location.search).get(key);
        if (val && /^[a-z0-9._-]{1,80}$/i.test(val))
            tags[key] = val;
    }
function signalEvent(event, position = '') {
    (window.dataLayer ??= []).push({ event, lang, position, masterclass: active.number, ...tags });
}
const film = $('video'), playButton = $('#play');
const audio = document.querySelector('audio');
function change(next) {
    lang = next;
    const ar = lang === 'ar';
    document.documentElement.lang = lang;
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    const dates = new Intl.DateTimeFormat(ar ? 'ar-MA-u-nu-latn' : 'fr-FR', { timeZone: cfg.timeZone, dateStyle: 'full' });
    const format = (value) => dates.format(new Date(value + 'T12:00:00Z'));
    for (const e of all('[data-title]'))
        e.textContent = active.title;
    for (const e of all('[data-number]'))
        e.textContent = ar ? 'ماستر كلاس رقم ' + active.number : 'Masterclass n°' + active.number;
    for (const e of all('[data-date]')) {
        e.dateTime = active.date;
        e.textContent = format(active.date);
    }
    for (const e of all('[data-launch]'))
        e.textContent = format(cfg.launch);
    for (const e of all('[data-hour]'))
        e.textContent = ar ? active.time + ' بتوقيت المغرب' : active.time.replace(':', ' h ') + ' — Heure du Maroc';
    for (const e of all('[data-phone]'))
        e.textContent = cfg.whatsapp.replace(/^212/, '0').match(/.{1,2}/g)?.join(' ') || cfg.whatsapp;
    for (const e of all('[data-lang]'))
        e.setAttribute('aria-pressed', String(e.dataset.lang === lang));
    for (const link of all('.cta'))
        link.href = 'https://wa.me/' + cfg.whatsapp + '?text=' + encodeURIComponent(active.message[lang]);
    playButton.setAttribute('aria-label', ar ? 'شاهد الفيديو' : 'Lire la vidéo');
}
change(lang);
for (const el of all('[data-lang]'))
    el.onclick = () => {
        const next = el.dataset.lang === 'ar' ? 'ar' : 'fr';
        if (next === lang)
            return;
        change(next);
        try {
            localStorage.setItem('rewire-language', next);
        }
        catch { }
        signalEvent('language_change');
    };
signalEvent('landing_view');
for (const e of all('.cta'))
    e.addEventListener('click', () => { signalEvent('whatsapp_click', e.dataset.position); signalEvent('registration_intent', e.dataset.position); });
const milestones = new Set();
film.src = active.video;
playButton.onclick = () => { film.play().catch(() => { playButton.hidden = true; film.focus(); }); };
film.onplay = () => { audio?.pause(); playButton.hidden = true; signalEvent('video_play'); };
film.onended = () => { signalEvent('video_complete'); playButton.hidden = false; };
film.ontimeupdate = () => {
    let watched = 0;
    for (let i = 0; i < film.played.length; i++)
        watched += film.played.end(i) - film.played.start(i);
    for (const p of [25, 50, 75])
        if (film.duration > 0 && watched * 100 >= film.duration * p && !milestones.has(p)) {
            signalEvent(`video_${p}_percent`);
            milestones.add(p);
        }
};
if (audio)
    audio.onplay = () => { film.pause(); signalEvent('testimonial_audio_play', 'testimonials'); };
for (const el of all('.reviews details'))
    el.ontoggle = () => { if (el.open)
        signalEvent('testimonial_read', 'testimonials'); };
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const reveal = new IntersectionObserver(items => { for (const item of items)
        if (item.isIntersecting) {
            item.target.classList.add('enter');
            reveal.unobserve(item.target);
        } });
    for (const e of all('section'))
        reveal.observe(e);
}

for(const card of document.querySelectorAll('[data-person]')){
 if(!window.REWIRE.authorizedTestimonials.includes(card.dataset.person))card.remove()
}
if(!document.querySelector('.voices article'))document.querySelector('.reviews')?.remove()
