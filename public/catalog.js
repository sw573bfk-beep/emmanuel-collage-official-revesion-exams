/* EC Revisions: what's on the site, in one place.
   - YEARS: each year's subjects. A subject with no `href` shows "Term 1 topics coming soon".
     When a new pack is ready, give that subject an href (and topics) and it lights up for that year.
   - ARCHIVE: the old 2026 Year 8 packs. They still work, from the "Old Year 8 revision" link,
     and their topic lists are kept here (the admin page shows them, so teachers can pick topics later).
   - PAGES: everything else, for the search box. */
(() => {
  const M = (id, name, unit) => ({ id, name, unit, href: '/maths/#learn-' + id });
  const S = (id, name, unit) => ({ id, name, unit, href: '/science/#learn-' + id });
  const SUBJECTS = [
    { id: 'maths', name: 'Maths', icon: '📐', glyph: 'y = mx + c' },
    { id: 'science', name: 'Science', icon: '🧪', glyph: 'H₂O' },
    { id: 'english', name: 'English', icon: '📖', glyph: '“ ”' },
    { id: 'humanities', name: 'Humanities', icon: '🌏', glyph: 'HASS' }
  ];
  const YEARS = {
    8: { name: 'Year 8', term: 'Term 1', subjects: { maths: null, science: null, english: null, humanities: null } },
    9: { name: 'Year 9', term: 'Term 1', subjects: { maths: null, science: null, english: null, humanities: null } }
  };
  const ARCHIVE = [
    { id: 'y8-maths', subject: 'maths', name: 'Year 8 Maths: Week 7 exam', when: '2026', href: '/maths/',
      units: [['ineq', 'Equations & inequalities (Chapter 7)'], ['lin', 'Linear relations (Chapter 9)'], ['space', 'Transformations, congruence & similarity (Chapter 10)'], ['pct', 'Decimals & percentages (Chapter 3)']],
      topics: [M('7I', 'Inequalities', 'ineq'), M('7J', 'Solving inequalities', 'ineq'), M('EQ', 'Solving linear equations', 'ineq'),
        M('L1', 'Cartesian plane, tables & plotting', 'lin'), M('L2', 'Gradient', 'lin'), M('L3', 'y = mx + c and intercepts', 'lin'), M('L4', 'Writing rules from tables & situations', 'lin'), M('L5', 'Using rules: substitute, solve & interpret', 'lin'),
        M('10A', 'Reflection', 'space'), M('10B', 'Translation', 'space'), M('10C', 'Rotation', 'space'), M('10D', 'Congruent figures', 'space'), M('10E', 'Congruent triangles', 'space'), M('10G', 'Congruence & quadrilaterals', 'space'), M('10H', 'Similar figures', 'space'), M('10I', 'Similar triangles', 'space'), M('XYZ', '3D coordinates', 'space'),
        M('3F', 'Terminating, recurring & rounding decimals', 'pct'), M('3G', 'Converting fractions, decimals & percentages', 'pct'), M('3H', 'Finding & expressing percentages', 'pct'), M('3I', 'Increasing & decreasing by a percentage', 'pct'), M('3J', 'Calculating percentage change', 'pct'), M('3K', 'Unitary method & reverse percentages', 'pct')],
      extras: [['Revision booklet', '/maths/#booklet'], ['Practice exam', '/maths/#exam'], ['Ask a question (step-by-step solver)', '/maths/#ask'], ['Flashcards', '/maths/#cards'], ['Glossary', '/maths/#glossary'], ['Need to know', '/maths/#need'], ['Last minute', '/maths/#last']] },
    { id: 'y8-science', subject: 'science', name: 'Year 8 Science: Chemistry', when: '2026', href: '/science/',
      units: [['chg', 'Changes'], ['rx', 'Reactions'], ['types', 'Types of reaction'], ['skills', 'Exam skills']],
      topics: [S('C1', 'Physical and chemical changes', 'chg'), S('C2', 'Observing, analysing and justifying', 'chg'), S('C3', 'Reactants and products', 'rx'), S('C4', 'Word equations', 'rx'), S('C5', 'Conservation of mass', 'rx'),
        S('C6', 'Exothermic and endothermic reactions', 'types'), S('C7', 'Combustion', 'types'), S('C8', 'Corrosion', 'types'), S('C9', 'Mixed exam skills', 'skills')],
      extras: [['Booklet, workbook questions and the salts graph task', '/science/#booklet']] },
    { id: 'y8-english', subject: 'english', name: 'Year 8 English: The Invention of Hugo Cabret', when: '2026', href: '/english/',
      units: [['themes', 'Themes'], ['chars', 'Characters'], ['skills', 'Practice']],
      topics: [['isolation', 'Isolation'], ['awe', 'Awe and amazement'], ['family', 'Family and friends'], ['memory', 'Memory and the past'], ['truth', 'Truth']].map(([id, name]) => ({ id, name: 'Theme: ' + name, unit: 'themes', href: '/english/#ideas' }))
        .concat([['etienne', 'Étienne'], ['jeanne', 'Mama Georges (Jeanne)'], ['isabelle', 'Isabelle'], ['georges', 'Papa Georges (Georges Méliès)'], ['inspector', 'The Station Inspector']].map(([id, name]) => ({ id, name: 'Character: ' + name, unit: 'chars', href: '/english/#characters' })))
        .concat([{ id: 'setting', name: 'Setting and climax', unit: 'skills', href: '/english/#overview' }, { id: 'quiz', name: 'Quiz', unit: 'skills', href: '/english/#quiz' }, { id: 'write', name: 'Write a gap', unit: 'skills', href: '/english/#write' }, { id: 'cards', name: 'Flashcards', unit: 'skills', href: '/english/#cards' }]),
      extras: [] }
  ];
  const PAGES = [
    { name: 'Home', icon: '🏠', href: '/', k: 'subjects start' },
    { name: 'Leaderboard', icon: '🏆', href: '/leaderboard/', k: 'points rank top scores year 8 year 9' },
    { name: 'Chat', icon: '💬', href: '/chat/', k: 'messages friends beau talk' },
    { name: 'My profile', icon: '👤', href: '/me/', k: 'stats badges rewards picture frame title me account' },
    { name: 'My mistakes', icon: '❌', href: '/me/#mistakes', k: 'wrong answers fix redo' },
    { name: 'Settings', icon: '⚙️', href: '/me/#settings', k: 'password dark mode year change my year school year options' },
    { name: 'Change my year', icon: '🎓', href: '/me/#settings', k: 'year 8 year 9 school year grade' },
    { name: 'Daily challenge', icon: '⚡', href: '/challenge/', k: 'questions streak 5 mixed' },
    { name: 'Study timer', icon: '⏲️', href: '#timer', k: 'pomodoro focus clock' },
    { name: 'Play with friends', icon: '🎮', href: '/play/', k: 'game quiz speed treasure parkour' },
    { name: 'News', icon: '📰', href: '/news/', k: 'updates new what changed winners' },
    { name: 'Feedback', icon: '💡', href: '/feedback/', k: 'report mistake idea bug suggestion rate' },
    { name: 'Privacy and safety', icon: '🔒', href: '/privacy/', k: 'data saved who can see' },
    { name: 'Old Year 8 revision (2026)', icon: '📦', href: '/#archive', k: 'archive old packs week 7 chemistry hugo cabret' }
  ];
  // 🔍 the search index: pages, this year's subjects, then the archived topics
  function index(year) {
    const out = [];
    PAGES.forEach(p => out.push({ t: p.name, s: 'Page', icon: p.icon, u: p.href, k: p.k || '' }));
    const Y = YEARS[year];
    if (Y) SUBJECTS.forEach(su => { const c = Y.subjects[su.id]; out.push({ t: Y.name + ' ' + su.name, s: c && c.href ? Y.term : Y.term + ' topics coming soon', icon: su.icon, u: c && c.href ? c.href : '/#subjects', k: su.id }); (c && c.topics || []).forEach(tp => out.push({ t: tp.name, s: Y.name + ' ' + su.name, icon: su.icon, u: tp.href, k: '' })); });
    ARCHIVE.forEach(a => { const su = SUBJECTS.find(x => x.id === a.subject);
      out.push({ t: a.name, s: 'Old Year 8 revision (' + a.when + ')', icon: '📦', u: a.href, k: su.name });
      a.topics.forEach(tp => out.push({ t: tp.name, s: 'Old Year 8 ' + su.name + (/^\w{1,3}$/.test(tp.id) && a.subject !== 'english' ? ' · ' + tp.id : ''), icon: su.icon, u: tp.href, k: tp.id + ' ' + su.name }));
      a.extras.forEach(([n, u]) => out.push({ t: n, s: 'Old Year 8 ' + su.name, icon: su.icon, u, k: su.name })); });
    return out;
  }
  // best matches first: every word must appear; starts-of-words score higher
  function search(q, year) {
    const words = String(q || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).filter(Boolean); if (!words.length) return [];
    const norm = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return index(year).map(e => {
      const title = norm(e.t), all = title + ' ' + norm(e.s) + ' ' + norm(e.k); let score = 0;
      for (const w of words) { if (!all.includes(w)) return null; score += title.startsWith(w) ? 6 : new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(title) ? 4 : title.includes(w) ? 2 : 1; }
      if (e.s === 'Page') score += 0.5;
      return { e, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 8).map(x => x.e);
  }
  window.EC_CATALOG = { SUBJECTS, YEARS, ARCHIVE, PAGES, index, search };
})();
