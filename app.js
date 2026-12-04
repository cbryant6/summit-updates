/* Summit Updates: app shell, feed and "Post an update".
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
  // After a post, ignore "Post update" for this long, so the second click of a
  // double click doesn't show "Add a title." on the freshly cleared form.
  const POST_COOLDOWN_MS = 1000;
  const TITLE_MAX = 80;
  const BODY_MAX = 600;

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

  // ----- Post an update (managers) -----

  // Shows or clears a field's inline message and keeps screen readers in step.
  function setError(field, message) {
    field.error.textContent = message;
    field.error.hidden = !message;
    const ids = [field.describedBy, message ? field.error.id : ''].filter(Boolean).join(' ');
    if (ids) field.control.setAttribute('aria-describedby', ids);
    else field.control.removeAttribute('aria-describedby');
    if (field.control.tagName === 'FIELDSET') return; // Groups don't take aria-invalid.
    if (message) field.control.setAttribute('aria-invalid', 'true');
    else field.control.removeAttribute('aria-invalid');
  }

  function textField(id, labelText, max, multiline) {
    const wrapper = el('div', 'field');
    const label = el('label', 'field__label', labelText);
    label.htmlFor = id;
    const hint = el('p', 'field__hint', 'Up to ' + max + ' characters');
    hint.id = id + '-hint';
    const control = el(multiline ? 'textarea' : 'input', 'field__input');
    control.id = id;
    if (multiline) control.rows = 6;
    else control.type = 'text';
    control.maxLength = max;
    control.required = true;
    control.autocomplete = 'off';
    const error = el('p', 'field__error');
    error.id = id + '-error';
    wrapper.append(label, hint, control, error);

    const field = { wrapper, control, error, describedBy: hint.id };
    setError(field, '');
    return field;
  }

  function checkRow(text, value) {
    const label = el('label', 'check');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = value;
    label.append(input, el('span', '', text));
    return { label, input };
  }

  // Rachel: her store as fixed text. Michael: "All stores" plus one box per store.
  function storeChoice(person) {
    if (person.role !== 'ops_manager') {
      const wrapper = el('div', 'field');
      wrapper.append(el('p', 'field__label', 'Stores'), el('p', 'field__fixed', storeLabel(person)));
      return { wrapper, field: null, selected: () => [person.storeId] };
    }

    const fieldset = el('fieldset', 'field field__group');
    fieldset.appendChild(el('legend', 'field__label', 'Stores'));
    const all = checkRow('All stores', '');
    all.label.classList.add('check--all');
    const boxes = state.stores.map((store) => checkRow(store.name, store.id));
    const list = el('div', 'checks');
    boxes.forEach((box) => list.appendChild(box.label));
    const error = el('p', 'field__error');
    error.id = 'post-stores-error';
    fieldset.append(all.label, list, error);

    all.input.addEventListener('change', () => {
      boxes.forEach((box) => { box.input.checked = all.input.checked; });
    });
    boxes.forEach((box) => box.input.addEventListener('change', () => {
      all.input.checked = boxes.every((other) => other.input.checked);
    }));

    const field = { wrapper: fieldset, control: fieldset, error, describedBy: '', focusTarget: all.input };
    setError(field, '');
    return {
      wrapper: fieldset,
      field,
      selected: () => boxes.filter((box) => box.input.checked).map((box) => box.input.value)
    };
  }

  // "Downtown", "Downtown and Northgate", "Downtown, Northgate and Eastside"
  function joinNames(names) {
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }

  function postedMessage(storeIds) {
    const names = state.stores.filter((store) => storeIds.includes(store.id)).map((store) => store.name);
    if (names.length > 1 && names.length === state.stores.length) return 'Posted to all stores.';
    return 'Posted to ' + joinNames(names) + '.';
  }

  function newPostId(now) {
    const base = 'post-' + now.toString(36);
    let id = base;
    for (let n = 2; findById(state.posts, id); n++) id = base + '-' + n;
    return id;
  }

  function renderPostForm(person, screen) {
    screen.appendChild(el('h1', 'screen__title', 'Post an update'));

    const form = el('form', 'post-form');
    form.noValidate = true; // Our own inline messages, not the browser's bubbles.

    const title = textField('post-title', 'Title', TITLE_MAX, false);
    const message = textField('post-message', 'Message', BODY_MAX, true);
    const stores = storeChoice(person);

    const mustReadField = el('div', 'field');
    const mustReadLabel = el('label', 'switch');
    const mustRead = document.createElement('input');
    mustRead.type = 'checkbox';
    mustRead.className = 'switch__input';
    mustRead.setAttribute('role', 'switch');
    mustReadLabel.append(el('span', 'switch__text', 'Must read'), mustRead);
    mustReadField.appendChild(mustReadLabel);

    const actions = el('div', 'post-form__actions');
    const submit = el('button', 'button button--primary post-form__submit', 'Post update');
    submit.type = 'submit';
    const posted = el('p', 'post-form__posted');
    posted.setAttribute('role', 'status');
    actions.append(submit, posted);

    form.append(title.wrapper, message.wrapper, stores.wrapper, mustReadField, actions);
    screen.appendChild(form);

    let lastPostAt = 0; // Per form, so a fresh form never waits.

    // Starting the next post clears "Posted to …"; fixing a field clears its message.
    const onEdit = () => {
      posted.textContent = '';
      if (title.control.value.trim()) setError(title, '');
      if (message.control.value.trim()) setError(message, '');
      if (stores.field && stores.selected().length) setError(stores.field, '');
    };
    form.addEventListener('input', onEdit);
    form.addEventListener('change', onEdit); // Runs after "All stores" has updated the boxes.

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (Date.now() - lastPostAt < POST_COOLDOWN_MS) return;

      const titleText = title.control.value.trim();
      const messageText = message.control.value.trim();
      const storeIds = stores.selected();

      setError(title, titleText ? '' : 'Add a title.');
      setError(message, messageText ? '' : 'Add a message.');
      if (stores.field) setError(stores.field, storeIds.length ? '' : 'Pick at least one store.');

      const firstProblem = !titleText ? title.control
        : !messageText ? message.control
          : !storeIds.length ? stores.field.focusTarget
            : null;
      if (firstProblem) {
        posted.textContent = '';
        firstProblem.focus();
        return;
      }

      const now = Date.now();
      lastPostAt = now;
      state.posts.push({
        id: newPostId(now),
        title: titleText,
        body: messageText,
        mustRead: mustRead.checked,
        storeIds,
        authorId: person.id,
        createdAt: new Date(now).toISOString()
      });
      save();

      form.reset();
      posted.textContent = postedMessage(storeIds);
      posted.scrollIntoView({ block: 'nearest' });
    });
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
      renderPostForm(person, screen);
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
