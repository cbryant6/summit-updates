/* Summit Updates: app shell.
   Loads saved data (or the seed data), draws the "Demo: view as" switcher,
   the chosen person's screen and the demo controls. */
(() => {
  'use strict';

  const STORAGE_KEY = 'summit-updates';
  const DATA_VERSION = 1;
  const NOTICE_MS = 4000;

  const ROLE_LABELS = {
    associate: 'Sales Associate',
    store_manager: 'Store Manager',
    ops_manager: 'Operations Manager'
  };

  let state;
  let noticeTimer = null;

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

  function renderScreen() {
    const person = findById(state.people, state.personId);
    const isManager = person.role !== 'associate';

    // Associates get a phone-width column; managers get a wider one.
    document.body.classList.toggle('layout-phone', !isManager);
    document.body.classList.toggle('layout-wide', isManager);

    const card = el('section', 'placeholder');
    card.appendChild(el('h1', 'placeholder__name', person.name));
    card.appendChild(el('p', 'placeholder__meta',
      [roleLabel(person), storeLabel(person)].filter(Boolean).join(' · ')));
    card.appendChild(el('p', 'placeholder__note', isManager
      ? "Post an update and Who's seen it will show here."
      : 'Your updates will show here.'));

    const screen = document.getElementById('screen');
    screen.textContent = '';
    screen.appendChild(card);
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
