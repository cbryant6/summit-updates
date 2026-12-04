/* Summit Updates: app shell, feed, "Post an update" and "Who's seen it".
   Loads saved data (or the seed data), draws the "Demo: view as" switcher,
   the chosen person's screen and the demo controls. */
(() => {
  'use strict';

  const STORAGE_KEY = 'summit-updates';
  // This tab's persona, in sessionStorage: kept per tab and through a refresh.
  // An agreed exception to "one localStorage key", which every tab shares.
  const TAB_PERSONA_KEY = 'summit-updates-persona';
  const DATA_VERSION = 1;
  const NOTICE_MS = 4000;
  // After a "Got it", ignore other "Got it" taps for this long. The next card
  // slides into the same spot, so a fast double tap could confirm it unread.
  const CONFIRM_COOLDOWN_MS = 600;
  // After a post, ignore "Post update" for this long, so the second click of a
  // double click doesn't show "Add a title." on the freshly cleared form.
  const POST_COOLDOWN_MS = 1000;
  // After "Who's seen it" appears, ignore taps that would open a post for this
  // long. After "Post update" or "Back" the list lands under the finger, so the
  // second tap of a double tap could open whichever post is there.
  const OPEN_COOLDOWN_MS = 600;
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
  // Who this tab is viewing as. state.personId is only the last persona chosen
  // in any tab, which is where a newly opened tab starts.
  let tabPersonId;
  let noticeTimer = null;
  let lastConfirmAt = 0;
  let listShownAt = 0;

  // Which manager screen is showing. Not saved: a refresh or a persona switch
  // starts again on "Who's seen it".
  let view = freshView();
  let managerUi = null;

  function freshView() {
    return { tab: 'seen', postId: null, store: '', posted: '' };
  }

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

  // The saved data if it can be read and looks right, otherwise null.
  function readSaved() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
      return looksValid(saved) ? saved : null;
    } catch (e) {
      return null; // Storage is blocked or the saved copy is unreadable.
    }
  }

  // Saved data if it can be read, otherwise a fresh copy of the seed data.
  function loadState() {
    const saved = readSaved();
    if (!saved) {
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

  // Before every change: take the latest saved data, in case another tab has
  // saved since. If it can't be read, keep working from what's in memory.
  function syncFromStorage() {
    const latest = readSaved();
    if (!latest || !isPersona(latest, tabPersonId)) return false;
    state = latest;
    return true;
  }

  function readTabPersona() {
    try {
      return window.sessionStorage.getItem(TAB_PERSONA_KEY);
    } catch (e) {
      return null;
    }
  }

  function saveTabPersona(personId) {
    try {
      window.sessionStorage.setItem(TAB_PERSONA_KEY, personId);
    } catch (e) {
      // Not available here: the persona is kept in memory for this tab.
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

  // ----- Stores and counts -----

  function storeName(id) {
    const store = findById(state.stores, id);
    return store ? store.name : '';
  }

  // "Downtown", "Downtown and Northgate", "Downtown, Northgate and Eastside"
  function joinNames(names) {
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }

  // "All stores", or the store names in store order.
  function storesLabel(storeIds) {
    const names = state.stores.filter((store) => storeIds.includes(store.id)).map((store) => store.name);
    if (names.length > 1 && names.length === state.stores.length) return 'All stores';
    return joinNames(names);
  }

  function postStoreIds(post) {
    return state.stores.map((store) => store.id).filter((id) => isForStore(post, id));
  }

  // The post's stores this manager can see: all of them for Michael, only
  // their own store for a store manager.
  function visibleStoreIds(person, post) {
    return postStoreIds(post).filter((id) => person.role === 'ops_manager' || id === person.storeId);
  }

  // Who should confirm (every associate in these stores, right now) and who has.
  function tallyFor(post, storeIds) {
    const people = state.people.filter((p) => p.role === 'associate' && storeIds.includes(p.storeId));
    const confirmed = new Map();
    people.forEach((p) => {
      const confirmation = findConfirmation(post.id, p.id);
      if (confirmation) confirmed.set(p.id, confirmation);
    });
    return { people, confirmed, total: people.length, done: confirmed.size };
  }

  // "2 of 6 confirmed". If the manager sees only some of the post's stores,
  // say which: "4 of 6 confirmed at Downtown".
  function countText(post, storeIds, tally) {
    const text = tally.done + ' of ' + tally.total + ' confirmed';
    return storeIds.length < postStoreIds(post).length ? text + ' at ' + storesLabel(storeIds) : text;
  }

  // ----- Actions -----

  function confirmPost(postId) {
    const now = Date.now();
    if (now - lastConfirmAt < CONFIRM_COOLDOWN_MS) return;

    syncFromStorage(); // So "already confirmed" also counts other tabs.
    const person = findById(state.people, tabPersonId);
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
    select.value = tabPersonId;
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

  function postedMessage(storeIds) {
    const label = storesLabel(storeIds);
    return 'Posted to ' + (label === 'All stores' ? 'all stores' : label) + '.';
  }

  function newPostId(now) {
    const base = 'post-' + now.toString(36);
    let id = base;
    for (let n = 2; findById(state.posts, id); n++) id = base + '-' + n;
    return id;
  }

  // onPosted(storeIds) runs after a post is saved and the form is cleared.
  function renderPostForm(person, container, onPosted) {
    container.appendChild(el('h1', 'screen__title', 'Post an update'));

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
    actions.appendChild(submit);

    form.append(title.wrapper, message.wrapper, stores.wrapper, mustReadField, actions);
    container.appendChild(form);

    let lastPostAt = 0; // Per form, so a fresh form never waits.

    // Fixing a field clears its message.
    const onEdit = () => {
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
        firstProblem.focus();
        return;
      }

      const now = Date.now();
      lastPostAt = now;
      syncFromStorage();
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
      onPosted(storeIds);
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

  // ----- Who's seen it (managers) -----

  // Decorative: the "X of Y confirmed" text next to it says the same thing.
  function progressBar(tally) {
    const bar = el('span', 'bar');
    bar.setAttribute('aria-hidden', 'true');
    const fill = el('span', 'bar__fill');
    fill.style.width = (tally.total ? Math.round((tally.done / tally.total) * 100) : 0) + '%';
    bar.appendChild(fill);
    return bar;
  }

  function mustReadRow(person, post) {
    const storeIds = visibleStoreIds(person, post);
    const tally = tallyFor(post, storeIds);
    const row = el('button', 'seen-row');
    row.type = 'button';
    row.dataset.postId = post.id;
    row.append(
      el('span', 'seen-row__title', post.title),
      el('span', 'seen-row__stores', storesLabel(postStoreIds(post))),
      el('span', 'seen-row__count', countText(post, storeIds, tally)),
      progressBar(tally)
    );
    row.addEventListener('click', () => openPost(post.id));
    return row;
  }

  function fyiRow(post) {
    const row = el('div', 'seen-row seen-row--fyi');
    row.append(
      el('span', 'tag tag--fyi', 'FYI'),
      el('span', 'seen-row__title', post.title),
      el('span', 'seen-row__stores', storesLabel(postStoreIds(post)))
    );
    return row;
  }

  function renderSeenList(person, container) {
    container.appendChild(el('h1', 'screen__title', "Who's seen it"));

    if (view.posted) {
      const line = el('p', 'seen__posted', view.posted);
      line.id = 'posted-line';
      line.tabIndex = -1;
      container.appendChild(line);
    }

    const posts = state.posts.filter((post) => visibleStoreIds(person, post).length > 0).sort(newestFirst);
    if (posts.length === 0) {
      container.appendChild(el('p', 'seen__empty', 'No updates yet. Post your first one.'));
    } else {
      const list = el('ul', 'seen-list');
      posts.forEach((post) => {
        const item = el('li');
        item.appendChild(post.mustRead ? mustReadRow(person, post) : fyiRow(post));
        list.appendChild(item);
      });
      container.appendChild(list);
    }
    listShownAt = Date.now();
  }

  function openPost(postId) {
    if (Date.now() - listShownAt < OPEN_COOLDOWN_MS) return;
    view = { ...view, postId, store: '', posted: '' };
    showManagerView();
    window.scrollTo(0, 0);
    const title = document.getElementById('detail-title');
    if (title) title.focus({ preventScroll: true });
  }

  function personList(people, detail) {
    const list = el('ul', 'people__list');
    people.forEach((p) => {
      const item = el('li', 'people__item');
      item.append(el('span', 'people__name', p.name), el('span', 'people__detail', detail(p)));
      list.appendChild(item);
    });
    return list;
  }

  // Copies the names one per line. If the browser won't, shows them in a box
  // with the text already selected.
  function copyNames(names, status, box) {
    const text = names.join('\n');
    const showBox = () => {
      status.textContent = '';
      box.textContent = '';
      const label = el('label', 'field__label', 'Names to copy');
      label.htmlFor = 'names-to-copy';
      const area = el('textarea', 'field__input copy-box__text');
      area.id = 'names-to-copy';
      area.readOnly = true;
      area.rows = Math.min(names.length, 10);
      area.value = text;
      box.append(label, area);
      box.hidden = false;
      area.focus();
      area.select();
    };

    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      showBox();
      return;
    }
    navigator.clipboard.writeText(text).then(() => {
      box.hidden = true;
      status.textContent = 'Copied ' + names.length + (names.length === 1 ? ' name' : ' names');
    }, showBox);
  }

  function renderPostDetail(person, post, container) {
    const back = el('button', 'button button--secondary detail__back', 'Back');
    back.type = 'button';
    back.addEventListener('click', () => {
      view = { ...view, postId: null, store: '' };
      showManagerView();
      const row = [...managerUi.seenArea.querySelectorAll('button.seen-row')]
        .find((button) => button.dataset.postId === post.id);
      if (row) row.focus();
    });

    const title = el('h1', 'screen__title detail__title', post.title);
    title.id = 'detail-title';
    title.tabIndex = -1;

    // With a store picked in the filter, the count, the bar and both lists are
    // for that store only: "2 of 3 confirmed at Northgate". Otherwise the whole post.
    const storeIds = visibleStoreIds(person, post);
    const filtered = storeIds.length > 1 && storeIds.includes(view.store);
    const shownIds = filtered ? [view.store] : storeIds;
    const shown = tallyFor(post, shownIds);
    container.append(
      back,
      title,
      el('p', 'detail__stores', storesLabel(postStoreIds(post))),
      el('p', 'detail__count', countText(post, shownIds, shown)),
      progressBar(shown)
    );

    // Store filter, only when the manager can see more than one of the post's stores.
    if (storeIds.length > 1) {
      const field = el('div', 'field detail__filter');
      const label = el('label', 'field__label', 'Store');
      label.htmlFor = 'store-filter';
      const select = el('select', 'field__input');
      select.id = 'store-filter';
      const every = el('option', '', storesLabel(storeIds));
      every.value = '';
      select.appendChild(every);
      storeIds.forEach((id) => {
        const option = el('option', '', storeName(id));
        option.value = id;
        select.appendChild(option);
      });
      if (filtered) select.value = view.store;
      select.addEventListener('change', () => {
        view = { ...view, store: select.value };
        showManagerView();
        const again = document.getElementById('store-filter');
        if (again) again.focus();
      });
      field.append(label, select);
      container.appendChild(field);
    }

    const storeOrder = (p) => state.stores.findIndex((store) => store.id === p.storeId);
    const confirmedAt = (p) => Date.parse(shown.confirmed.get(p.id).confirmedAt) || 0;
    const notConfirmed = shown.people.filter((p) => !shown.confirmed.has(p.id))
      .sort((a, b) => storeOrder(a) - storeOrder(b) || a.name.localeCompare(b.name));
    const confirmed = shown.people.filter((p) => shown.confirmed.has(p.id))
      .sort((a, b) => confirmedAt(b) - confirmedAt(a));

    // Not confirmed
    const waiting = el('section', 'people');
    const waitingHead = el('div', 'people__head');
    waitingHead.appendChild(el('h2', 'people__title', 'Not confirmed (' + notConfirmed.length + ')'));
    waiting.appendChild(waitingHead);
    if (notConfirmed.length === 0) {
      waiting.appendChild(el('p', 'people__empty', "Everyone's confirmed."));
    } else {
      const copy = el('button', 'button button--secondary', 'Copy names');
      copy.type = 'button';
      waitingHead.appendChild(copy);
      const status = el('p', 'people__copied');
      status.setAttribute('role', 'status');
      const box = el('div', 'copy-box');
      box.hidden = true;
      copy.addEventListener('click', () => copyNames(notConfirmed.map((p) => p.name), status, box));
      waiting.append(status, box, personList(notConfirmed, (p) => storeName(p.storeId)));
    }

    // Confirmed
    const done = el('section', 'people');
    const doneHead = el('div', 'people__head');
    doneHead.appendChild(el('h2', 'people__title', 'Confirmed (' + confirmed.length + ')'));
    done.appendChild(doneHead);
    if (confirmed.length === 0) {
      done.appendChild(el('p', 'people__empty', 'No one yet.'));
    } else {
      done.appendChild(personList(confirmed, (p) => formatWhen(shown.confirmed.get(p.id).confirmedAt)));
    }

    container.append(waiting, done);
  }

  // ----- Manager screens: tabs, "Post an update" and "Who's seen it" -----

  // The form is built once per persona and only hidden on the other tab, so a
  // half-written post survives switching tabs.
  function renderManager(person, screen) {
    const nav = el('nav', 'tabs');
    nav.setAttribute('aria-label', 'Manager screens');
    const tabs = {
      seen: el('button', 'tabs__button', "Who's seen it"),
      post: el('button', 'tabs__button', 'Post an update')
    };
    Object.keys(tabs).forEach((name) => {
      tabs[name].type = 'button';
      tabs[name].addEventListener('click', () => {
        view = { ...freshView(), tab: name };
        showManagerView();
      });
      nav.appendChild(tabs[name]);
    });

    const postArea = el('div', 'manager__post');
    renderPostForm(person, postArea, (storeIds) => {
      view = { ...freshView(), posted: postedMessage(storeIds) };
      showManagerView();
      window.scrollTo(0, 0);
      const line = document.getElementById('posted-line');
      if (line) line.focus({ preventScroll: true });
    });
    const seenArea = el('div', 'manager__seen');

    screen.append(nav, postArea, seenArea);
    managerUi = { person, tabs, postArea, seenArea };
    showManagerView();
  }

  function showManagerView() {
    const { person, tabs, postArea, seenArea } = managerUi;
    Object.keys(tabs).forEach((name) => {
      if (view.tab === name) tabs[name].setAttribute('aria-current', 'page');
      else tabs[name].removeAttribute('aria-current');
    });
    postArea.hidden = view.tab !== 'post';
    seenArea.hidden = view.tab !== 'seen';
    seenArea.textContent = '';
    if (view.tab !== 'seen') return;

    const post = view.postId ? findById(state.posts, view.postId) : null;
    if (post && post.mustRead && visibleStoreIds(person, post).length > 0) {
      renderPostDetail(person, post, seenArea);
    } else {
      view.postId = null;
      renderSeenList(person, seenArea);
    }
  }

  function renderScreen() {
    const person = findById(state.people, tabPersonId);
    const isManager = person.role !== 'associate';

    // Associates get a phone-width column; managers get a wider one.
    document.body.classList.toggle('layout-phone', !isManager);
    document.body.classList.toggle('layout-wide', isManager);

    const screen = document.getElementById('screen');
    screen.textContent = '';
    managerUi = null;
    if (isManager) {
      renderManager(person, screen);
    } else {
      renderFeed(person, screen);
    }
  }

  function render() {
    renderSwitcher();
    renderScreen();
  }

  // The first unused name: Casey Reed, Jamie Novak, … (100 pairings). If all
  // 100 are taken, the pairings repeat with a number: "Casey Reed 2".
  function nextHireName() {
    const { firstNames, lastNames } = SummitSeed.newHires;
    const taken = new Set(state.people.map((p) => p.name));
    for (let round = 1; ; round++) {
      for (let shift = 0; shift < lastNames.length; shift++) {
        for (let i = 0; i < firstNames.length; i++) {
          const name = firstNames[i] + ' ' + lastNames[(i + shift) % lastNames.length] +
            (round > 1 ? ' ' + round : '');
          if (!taken.has(name)) return name;
        }
      }
    }
  }

  function addNewHire() {
    syncFromStorage(); // So two tabs never pick the same name.
    const name = nextHireName();
    const storeId = SummitSeed.newHires.storeId;
    state.people.push({
      id: 'hire-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name,
      role: 'associate',
      storeId,
      addedAt: new Date().toISOString()
    });
    save();
    // Redraw "Who's seen it" if a manager is on it. The post form is left alone.
    if (managerUi) showManagerView();
    showNotice('Added ' + name + ' to ' + storeName(storeId) + '.');
  }

  function showNotice(text) {
    const notice = document.getElementById('demo-notice');
    notice.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, NOTICE_MS);
  }

  // ----- Start -----

  state = loadState();
  const tabChoice = readTabPersona();
  tabPersonId = isPersona(state, tabChoice) ? tabChoice : state.personId;
  saveTabPersona(tabPersonId);
  save();
  render();

  document.getElementById('view-as').addEventListener('change', (event) => {
    const personId = event.target.value;
    if (!isPersona(state, personId)) return;
    tabPersonId = personId;
    saveTabPersona(personId);
    syncFromStorage();
    state.personId = personId; // Remembered as the starting persona for a new tab.
    save();
    view = freshView(); // Each persona starts on "Who's seen it" with an empty form.
    renderScreen();
  });

  document.getElementById('reset-demo').addEventListener('click', () => {
    state = freshState(tabPersonId);
    view = { ...view, posted: '' };
    save();
    render();
    showNotice('Demo data restored.');
  });

  document.getElementById('add-hire').addEventListener('click', addNewHire);

  // Another tab saved: take its data and redraw. A manager's form (and any
  // half-written post) is left alone; only "Who's seen it" redraws. Nothing is
  // saved here, so tabs don't set each other off.
  window.addEventListener('storage', (event) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    if (!syncFromStorage()) return;
    if (managerUi) showManagerView();
    else renderScreen();
  });
})();
