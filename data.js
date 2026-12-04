/* Summit Updates: seed data.
   SummitSeed.build(now) returns a fresh copy of the starting data.
   Dates are set relative to `now` so the demo always looks recent. */
const SummitSeed = (() => {
  'use strict';

  // The people offered in the "Demo: view as" switcher, in display order.
  const personaIds = ['michael-grant', 'rachel-torres', 'alex-rivera', 'jordan-blake'];
  const defaultPersonaId = 'rachel-torres';

  const ALL_STORES = ['downtown', 'northgate', 'eastside', 'lakeside', 'harbor'];

  // "Add a new hire" (demo control): new associates join Downtown. Names are
  // paired from these lists, starting with Casey Reed. None match current staff.
  const newHires = {
    storeId: 'downtown',
    firstNames: ['Casey', 'Jamie', 'Avery', 'Riley', 'Parker', 'Quinn', 'Reese', 'Logan', 'Sydney', 'Emerson'],
    lastNames: ['Reed', 'Novak', 'Stone', 'Santos', 'Hayes', 'Bailey', 'Carter', 'Price', 'Wolfe', 'Hall']
  };

  // A local time `daysAgo` calendar days before `now`, at hour:minute.
  function at(now, daysAgo, hour, minute) {
    return new Date(
      now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute
    ).toISOString();
  }

  function build(now) {
    const stores = [
      { id: 'downtown', name: 'Downtown' },
      { id: 'northgate', name: 'Northgate' },
      { id: 'eastside', name: 'Eastside' },
      { id: 'lakeside', name: 'Lakeside' },
      { id: 'harbor', name: 'Harbor' }
    ];

    const addedAt = at(now, 180, 9, 0);
    const person = (id, name, role, storeId) => ({ id, name, role, storeId, addedAt });

    const people = [
      person('michael-grant', 'Michael Grant', 'ops_manager', null),
      person('rachel-torres', 'Rachel Torres', 'store_manager', 'downtown'),

      person('alex-rivera', 'Alex Rivera', 'associate', 'downtown'),
      person('priya-shah', 'Priya Shah', 'associate', 'downtown'),
      person('marcus-lee', 'Marcus Lee', 'associate', 'downtown'),
      person('dana-kim', 'Dana Kim', 'associate', 'downtown'),
      person('tomas-ortiz', 'Tomás Ortiz', 'associate', 'downtown'),
      person('bri-walker', 'Bri Walker', 'associate', 'downtown'),

      person('jordan-blake', 'Jordan Blake', 'associate', 'northgate'),
      person('mei-chen', 'Mei Chen', 'associate', 'northgate'),
      person('sam-okafor', 'Sam Okafor', 'associate', 'northgate'),

      person('lena-park', 'Lena Park', 'associate', 'eastside'),
      person('chris-nguyen', 'Chris Nguyen', 'associate', 'eastside'),
      person('omar-haddad', 'Omar Haddad', 'associate', 'eastside'),

      person('tess-morgan', 'Tess Morgan', 'associate', 'lakeside'),
      person('devin-brooks', 'Devin Brooks', 'associate', 'lakeside'),
      person('ana-flores', 'Ana Flores', 'associate', 'lakeside'),

      person('kyle-jensen', 'Kyle Jensen', 'associate', 'harbor'),
      person('ruth-abebe', 'Ruth Abebe', 'associate', 'harbor'),
      person('noah-patel', 'Noah Patel', 'associate', 'harbor')
    ];

    const posts = [
      {
        id: 'post-1',
        title: 'New closing checklist starts Monday',
        body: 'Starting Monday, closers follow the new checklist posted by the back office door. ' +
          'The main changes: count the drawer with a second person, and check the stockroom door ' +
          'before setting the alarm.',
        mustRead: true,
        storeIds: ALL_STORES.slice(),
        authorId: 'michael-grant',
        createdAt: at(now, 2, 7, 45)
      },
      {
        id: 'post-2',
        title: 'Spill and wet-floor procedure updated',
        body: 'Put out a wet-floor sign before you go for the mop, not after. ' +
          'Signs are now kept behind register 2 as well as in the stockroom.',
        mustRead: true,
        storeIds: ['downtown'],
        authorId: 'rachel-torres',
        createdAt: at(now, 1, 8, 5)
      },
      {
        id: 'post-3',
        title: 'Holiday hours for Dec 24 and Dec 26',
        body: 'All stores close at 5 PM on Dec 24 and open at 8 AM on Dec 26. ' +
          'Schedules are posted in the break room.',
        mustRead: false,
        storeIds: ALL_STORES.slice(),
        authorId: 'michael-grant',
        createdAt: at(now, 3, 7, 30)
      },
      {
        id: 'post-4',
        title: 'Employee discount extended through January',
        body: 'The holiday employee discount now runs through Jan 31. ' +
          'Show your badge at the register as usual.',
        mustRead: false,
        storeIds: ALL_STORES.slice(),
        authorId: 'michael-grant',
        createdAt: at(now, 4, 9, 15)
      }
    ];

    const confirmed = (postId, personId, daysAgo, hour, minute) =>
      ({ postId, personId, confirmedAt: at(now, daysAgo, hour, minute) });

    const confirmations = [
      // Post 1, closing checklist: 11 of 18 confirmed.
      confirmed('post-1', 'alex-rivera', 2, 8, 52),
      confirmed('post-1', 'priya-shah', 2, 9, 10),
      confirmed('post-1', 'marcus-lee', 2, 9, 41),
      confirmed('post-1', 'dana-kim', 2, 12, 15),
      confirmed('post-1', 'mei-chen', 2, 10, 5),
      confirmed('post-1', 'sam-okafor', 2, 13, 30),
      confirmed('post-1', 'lena-park', 2, 8, 20),
      confirmed('post-1', 'chris-nguyen', 2, 11, 48),
      confirmed('post-1', 'tess-morgan', 1, 9, 2),
      confirmed('post-1', 'devin-brooks', 1, 10, 26),
      confirmed('post-1', 'kyle-jensen', 1, 8, 37),

      // Post 2, wet-floor procedure (Downtown): 2 of 6 confirmed.
      confirmed('post-2', 'priya-shah', 1, 9, 14),
      confirmed('post-2', 'marcus-lee', 1, 10, 31)
    ];

    return { stores, people, posts, confirmations };
  }

  return { build, personaIds, defaultPersonaId, newHires };
})();
