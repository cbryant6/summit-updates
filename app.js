/* Summit Updates: app shell and feed.
   Loads saved data (or the seed data), draws the "Demo: view as" switcher,
   the chosen person's screen and the demo controls. */
(() => {
  'use strict';

  const STORAGE_KEY = 'summit-updates';
  const DATA_VERSION = 1;
  const NOTICE_MS = 4000;
  // After a "Got it", ignore other "Got it" taps for this long. The next card
  // slides into the same spot, so a fast double tap could confirm it unread.
  const CONFIRM_COOLDOWN_MS = 600;

  const ROLE_LABELS = {
    associate: 'Sales Associate',
    store_manager: 'Store Manager',
    ops_manager: 'Operations Manager'
  };

  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  let state;
  let noticeTimer = null;
  let lastConfirmAt = 0;

  // ----- Data -----

  function freshState(personId) {
    const seed = SummitSeed.build(new Date());
    return {
      version: DATA_VERSION,
      personId,
      stores: seed.stores,
      people: seed.people,
      posts: seed.posts,
      confirmations: seed.confirmations
    };
  }

  function isObject(value) {
    return value !== null && typeof value === 'object';
  }

  function isListOf(list, keys) {
    return Array.isArray(list) &&
      list.every((item) => isObject(item) && keys.every((key) => key in item));
  }

  function looksValid(data) {
    return isObject(data) &&
      data.version === DATA_VERSION &&
      isListOf(data.stores, ['id', 'name']) &&
      isListOf(data.people, ['id', 'name', 'role', 'storeId', 'addedAt']) &&
      isListOf(data.posts, ['id', 'title', 'body', 'mustRead', 'storeIds', 'authorId', 'createdAt']) &&
      isListOf(data.confirmations, ['postId', 'personId', 'confirmedAt']);
  }

  function isPersona(data, personId) {
    return SummitSeed.personaIds.includes(personId) && Boolean(findById(data.people, personId));
  }

  // Saved data if it can be read, otherwise a fresh copy of the seed data.
  function loadState() {
    let saved = null;
    try {
      saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    } catch (e) {
      saved = null; // Storage is blocked or the saved copy is unreadable.
    }
    if (!looksValid(saved)) {
      return freshState(SummitSeed.defaultPersonaId);
    }
    if (!isPersona(saved, saved.personId)) {
      saved.personId = SummitSeed.defaultPersonaId;
    }
    return isPersona(saved, saved.personId) ? saved : freshState(SummitSeed.defaultPersonaId);
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Saving isn't possible here (blocked or full). Keep working from memory.
    }
  }

  function findConfirmation(postId, personId) {
    return state.confirmations.find((c) => c.postId === postId && c.personId === personId) || null;
  }

  function isForStore(post, storeId) {
    return Array.isArray(post.storeIds) && post.storeIds.includes(storeId);
  }

  function newestFirst(a, b) {
    return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
  }

  // ----- Helpers -----

  function findById(list, id) {
    return list.find((item) => item.id === id) || null;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function roleLabel(person) {
    return ROLE_LABELS[person.role] || '';
  }

  function storeLabel(person) {
    if (person.storeId === null) return 'All stores';
    const store = findById(state.stores, person.storeId);
    return store ? store.name : '';
  }

  // "8:52 AM"
  function formatTime(date) {
    const hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return (hours % 12 || 12) + ':' + minutes + (hours < 12 ? ' AM' : ' PM');
  }

  // "Thu, Dec 3"
  function formatDate(date) {
    return DAY_NAMES[date.getDay()] + ', ' + MONTH_NAMES[date.getMonth()] + ' ' + date.getDate();
  }

  // Today: "8:52 AM". Any other day: "Tue, Dec 1, 8:52 AM".
  function formatWhen(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    const now = new Date();
    const isToday = date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate();
    return isToday ? formatTime(date) : formatDate(date) + ', ' + formatTime(date);
  }

  // ----- Actions -----

  function confirmPost(postId) {
    const now = Date.now();
    if (now - lastConfirmAt < CONFIRM_COOLDOWN_MS) return;

    const person = findById(state.people, state.personId);
    const post = findById(state.posts, postId);
    if (!person || !post || !post.mustRead || !isForStore(post, person.storeId)) return;
    if (findConfirmation(postId, person.id)) return; // Already confirmed: record it once.

    lastConfirmAt = now;
    state.confirmations.push({ postId, personId: person.id, confirmedAt: new Date(now).toISOString() });
    save();
    renderScreen();

    // The button is gone; keep keyboard and screen reader users in place.
    const heading = document.getElementById('before-your-shift');
    if (heading) heading.focus({ preventScroll: true });
  }

  // ----- Screens -----

  function renderSwitcher() {
    const select = document.getElementById('view-as');
    select.textContent = '';
    SummitSeed.personaIds.forEach((id) => {
      const person = findById(state.people, id);
      if (!person) return;
      const option = el('option', '', [person.name, roleLabel(person)].filter(Boolean).join(' – '));
      option.value = id;
      select.appendChild(option);
    });
    select.value = state.personId;
  }

  // Managers: "Post an update" and "Who's seen it" come in later stories.
  function renderPlaceholder(person, screen) {
    const card = el('section', 'placeholder');
    card.appendChild(el('h1', 'placeholder__name', person.name));
    card.appendChild(el('p', 'placeholder__meta',
      [roleLabel(person), storeLabel(person)].filter(Boolean).join(' · ')));
    card.appendChild(el('p', 'placeholder__note', "Post an update and Who's seen it will show here."));
    screen.appendChild(card);
  }

  function postCard(post, person, isOpen) {
    const card = el('article', isOpen ? 'card card--open' : 'card');

    if (isOpen) card.appendChild(el('p', 'tag', 'Must read'));

    const title = el('h3', 'card__title', post.title);
    card.appendChild(title);
    card.appendChild(el('p', 'card__body', post.body));

    const author = findById(state.people, post.authorId);
    card.appendChild(el('p', 'card__meta',
      [author ? author.name : '', formatWhen(post.createdAt)].filter(Boolean).join(' · ')));

    if (isOpen) {
      title.id = 'post-title-' + post.id;
      const button = el('button', 'button button--primary card__action', 'Got it');
      button.type = 'button';
      button.setAttribute('aria-describedby', title.id);
      button.addEventListener('click', () => confirmPost(post.id));
      card.appendChild(button);
    } else if (post.mustRead) {
      const confirmation = findConfirmation(post.id, person.id);
      card.appendChild(el('p', 'card__confirmed',
        ['Confirmed', confirmation ? formatWhen(confirmation.confirmedAt) : ''].filter(Boolean).join(' ')));
    }

    return card;
  }

  function renderFeed(person, screen) {
    const myPosts = state.posts.filter((post) => isForStore(post, person.storeId)).sort(newestFirst);
    const open = myPosts.filter((post) => post.mustRead && !findConfirmation(post.id, person.id));
    const updates = myPosts.filter((post) => !open.includes(post));

    screen.appendChild(el('h1', 'feed__who', [person.name, storeLabel(person)].filter(Boolean).join(' · ')));

    const shift = el('section', 'feed__section');
    const shiftHeading = el('h2', 'feed__heading', 'Before your shift');
    shiftHeading.id = 'before-your-shift';
    shiftHeading.tabIndex = -1;
    shift.appendChild(shiftHeading);
    if (open.length === 0) {
      shift.appendChild(el('p', 'feed__caught-up', "You're all caught up."));
    } else {
      open.forEach((post) => shift.appendChild(postCard(post, person, true)));
    }
    screen.appendChild(shift);

    if (updates.length > 0) {
      const section = el('section', 'feed__section');
      section.appendChild(el('h2', 'feed__heading', 'Updates'));
      updates.forEach((post) => section.appendChild(postCard(post, person, false)));
      screen.appendChild(section);
    }
  }

  function renderScreen() {
    const person = findById(state.people, state.personId);
    const isManager = person.role !== 'associate';

    // Associates get a phone-width column; managers get a wider one.
    document.body.classList.toggle('layout-phone', !isManager);
    document.body.classList.toggle('layout-wide', isManager);

    const screen = document.getElementById('screen');
    screen.textContent = '';
    if (isManager) {
      renderPlaceholder(person, screen);
    } else {
      renderFeed(person, screen);
    }
  }

  function render() {
    renderSwitcher();
    renderScreen();
  }

  function showNotice(text) {
    const notice = document.getElementById('demo-notice');
    notice.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, NOTICE_MS);
  }

  // ----- Start -----

  state = loadState();
  save();
  render();

  document.getElementById('view-as').addEventListener('change', (event) => {
    const personId = event.target.value;
    if (!isPersona(state, personId)) return;
    state.personId = personId;
    save();
    renderScreen();
  });

  document.getElementById('reset-demo').addEventListener('click', () => {
    state = freshState(state.personId);
    save();
    render();
    showNotice('Demo data restored.');
  });
})();
