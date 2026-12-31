---
name: portal-record-pages
description: Convert a list page of Shuttle.Portal, along with the drawers, sub-pages and expanded rows of its records, to the standard identities layout - an `s-list-view` with a compact filter bar, combined columns and an active switch, where view and edit open the record with a section navigation on the left and an independent page per section, which is read-only when viewing. Use when asked to apply the identities layout, the list view, the management view, the filter bar or the record pages to a page of the Portal (e.g. roles, clients, tenants, schedules), when adding a new list page with records, or when a page still uses `s-filter-bar` with `v-data-table` directly.
---

# Record pages

The identity pages are the reference implementation. Read them before changing another page, and follow them rather than
this text wherever the two differ. All paths are relative to `Shuttle.Portal`.

| Part | File |
| --- | --- |
| List | `src/views/Access/Identities.vue` |
| New record, in the drawer | `src/views/Access/Identity.vue`, with `src/composables/useDrawerForm.ts` |
| Management view | `src/views/Access/IdentityManagement.vue` |
| Section with a form | `src/views/Access/IdentityGeneral.vue`, with `src/composables/useRecordForm.ts` |
| Section with a list and actions | `src/views/Access/IdentityNames.vue` |
| Sections that assign other records | `src/views/Access/IdentityRoles.vue`, `IdentityTenants.vue`, with `src/composables/useAssignments.ts` and `src/components/AssignmentTable.vue` |
| Section with only an action | `src/views/Access/IdentityPassword.vue` |
| Loading, changing and sharing the record | `src/composables/useRecordManagement.ts` (`provideRecord`, `useRecord`) |
| Routes and their permissions | `src/router/records.ts` (`getRecordRoutes`), used by the `/identities` route in `src/router/index.ts` |
| Links to a record and its sections | `src/composables/useRecordRoutes.ts` |
| State of the list | `src/composables/useSearchList.ts`, `useListFilters.ts` (`ListFilter`, `ListFilterPreset`), `useListView.ts` (`ListViewDefinition`) |
| Active switch | `src/components/StatusSwitch.vue`, with `src/composables/useRecordStatus.ts` for its request |
| Download of the selected records | `src/composables/useJsonDownload.ts` |
| Section that only shows details | `src/views/Access/TenantGeneral.vue`, with `src/components/DetailList.vue` |
| Records that are only viewed | `src/views/Access/Sessions.vue`, `TenantAccessGrants.vue` (presets) and `TenantAccessLog.vue` |

The shared components are registered in `src/plugins/index.ts`: `s-list-view`, `s-list`, `s-list-filter-bar`, `s-page`, `s-sections`,
`s-read-only`, `s-btn-view` and `s-btn-edit`.

## Scope

Convert the page or pages that were asked for. When asked for "all pages", work through
[references/pages.md](references/pages.md) one page at a time, and complete and verify each before the next. The inventory was
taken on 2026-12-31, so check it against `src/views`.

Before editing a page, decide on and state briefly: the columns that are combined, the sections with the permissions of each to view
and to change, whether the API processes a change later, how the record is activated and deactivated, and anything that does not fit the
layout. Ask only when a choice would remove something a user can do today.

## 1. The list

- Replace the card, `s-title`, `s-filter-bar`, `s-find-in-results` and `v-data-table` with `s-list-view`, and use `useSearchList` for the
  state. The Portal has several APIs, so pass the one that has the endpoint, e.g. `api: accessApi`.
- The `specification` holds only filters, since all of them are removed by "Clear". A value that is always sent goes in `fixed`. A limit
  on the rows is named by `maximumRowsKey` (`maximumRows`, or `pageSize` for the tenant access log). Other settings go in the `#options`
  slot, which receives `specification` and `set`.
- A filter has a `key`, `label`, `icon`, the `fields` that it sets, and `describe` for its chip; its editor is the `#editor-{key}` slot.
  Keep the icons of the filters and presets. `standard` filters are always shown, and `wide` is for date ranges, which use
  `s-date-range-filter` with the same time precision as before. Filters are applied as they change.
- Keep every existing filter, preset, option, permission, row action and `v-if`. When a value in a row can be clicked to filter by
  it (e.g. the client id), set the property of the `specification`, as before.
- Row actions go in `#item-actions`; `ListTable` adds the column, so remove the old header. Every record has **View** and then **Edit** as its first
  actions, in the table and on the cards. A list whose records cannot be changed only has View.

  ```vue
  <template #item-actions="{ item }">
    <s-strip>
      <s-btn-view :permission="Permissions.Identities.View" @click="show(item, true)" />
      <s-btn-edit v-if="canEdit(item)" @click="show(item)" />
      <!-- other actions, e.g. remove -->
    </s-strip>
  </template>
  ```

  `canEdit` uses `getRecordRoute(item.id, false)`, which is `undefined` when no section may be changed, together with any rule of the record.
- The add button is `add-label`, `add-permission` (`getRegisterPermission(Permissions.Roles)`) and `@add`; it needs a `new-{record}` text. Other buttons of the
  page (e.g. upload and download) go in the `#actions` slot.
- Offer the `table` (`ListTable`) and `cards` (`ListCards`) views, with `titleKey` and `subtitleKey` for the cards. These refer to the `key`
  of a field, or its `value` when that is a string.
- Set `hideOnMobile: true` on the table view. A phone then shows the cards, while the view that was selected on a wider screen is still
  remembered. Every page therefore needs the cards view, and everything that can be done in the table has to be possible on a card.
- **Selection.** Pages with bulk actions (e.g. download) set `selectable`, use `v-model:selected`, and pass `item-value` when the id is not `id`.
  It works in both views.
- A page without an endpoint that searches, or whose list only exists in the browser (e.g. the vault), may not fit `useSearchList`; say so
  instead of forcing it.

### Combined columns

Combine two values when the second one describes or identifies the first, and is seldom compared down the column on its own: a name
with its description, a registration date with who registered it, a status with the date it was reached. Leave values apart when users sort
by them, compare them between rows, or would have to guess which is which. Combine at most two or three.

```vue
<template #item.name="{ item, value }">
  <div class="flex flex-col py-1">
    <div>{{ value }}</div>
    <div v-if="item.description" class="text-sm font-normal text-neutral-600 dark:text-neutral-400">{{ item.description }}</div>
  </div>
</template>
```

- The primary value stays the `value` of the header, so sorting still works. Sorting by the secondary value is lost: report it.
- Add the secondary property to `searchValues`, otherwise "Find in loaded results" no longer finds it. It holds property names; a
  value that is formatted (e.g. a date) has to be part of the `value` instead.
- A header whose `value` is a function needs a `key`, which names its slot.
- The slot is also used by the cards, so check both views.
- Propose the removal of a column that only repeats a detail nobody acts on; do not just remove it.

### Expanded rows

`s-list-view` has no expanded rows. What a row shows when it is expanded becomes a section of the record. A list without editing (sessions,
processes, tenant access grants, the access log) therefore also gets a View page, but no Edit; its record routes have no `Manage`
permission. Actions on the content of an expanded row (e.g. removing a redirect URI) move to that section.

### Status

- The status of a record is the `StatusSwitch` in the last column of the list, which is on while the record is active. It is never a field in
  a form or a button. Its header has a `key` and `showEmpty: true`, so that the cards always show it.
- The page supplies the request in `save`, since the APIs differ (e.g. `PATCH .../status` with `1` and `2` in Shuttle.Access). Look
  up the values in the domain of the API, since an undefined value may be accepted without any effect. That function also updates the
  record once the change has been processed. The switch keeps its position when `save` fails.
- Pass a `confirmation` text when deactivating has consequences, `disabled` when the record can no longer be changed, and the `Manage`
  permission of the record.
- Check that the list still returns a record that has been deactivated, since it can otherwise not be activated again.
- A record that is really deleted keeps its delete button and confirmation. Do not present a permanent deletion as a switch, and do not
  add a status where the API has none; propose it instead.
- A third status (e.g. a removed permission) is a label next to the name, since the switch only knows active and inactive.

## 2. The management view

View and Edit both open the management view, with the section navigation on the left. The drawer is only used to add a record.

- **Sections.** General holds the name, description and other details that are changed together, also when each has an endpoint of its own.
  Anything with its own list or its own permission becomes a section, as do sub-pages that are reached from a row action (e.g. rename, permissions,
  operations), tabs and expanded rows. Actions that cannot be undone are last.
- **The navigation is always shown**, also when there is only one section: never leave out `s-sections`.
- **Header.** `s-page` with the name as the title, one identifying value as the description, and `close-path` to the list.
- **Content.** `s-sections`, then `s-read-only` with `:view-only="isViewing"` around the `router-view`. Each section is a `v-card flat border` with a
  title. The `:key` of the section contains the id and `isViewing`. A record that is not found shows `_messages.record-not-found`.
- **Forms in a section** use `s-form` with `section`, so that the fields align with the title and any tables of the card, and are at most 700
  pixels wide. Tables stay outside the form and use the full width. A form in a drawer does not use `section`.
- **Fields** are in a single column. Only short fields that belong together (e.g. first and last name, or a from and to date) are next to each
  other, in a `<div class="grid gap-x-4 @md:grid-cols-2">` within a `<div class="@container">`. The width of the form then decides
  whether there is room for both, also in a narrow drawer.
- **State.** The management view calls `provideRecord` with the `api`, the `path` of the endpoints and the id, and the sections call `useRecord`. This needs an
  endpoint that returns a single record; where there is none, use `find` (e.g. a search by id, as `SessionManagement.vue` does), and say so
  rather than searching for the record without mentioning it. Copy nested
  lists into the state of a form, since the loaded record is otherwise changed while editing.
- **Unsaved changes.** A section with a form uses `useRecordForm`, which saves the record and confirms that changes may be discarded.
- **Removing** a record remains a row action of the list.

### Saving

`change` of `useRecord` sends the requests, waits for the record to have the change, shows "Saved" and refreshes the list. The user stays on
the section.

- Shuttle.Access, and any other API that answers with `202 Accepted`, processes a change later. Provide `isApplied`, which compares a
  loaded record to what was entered. The record is loaded for a few seconds until it is `true`; otherwise "Request sent" is shown, and the
  entered values remain.
- An API that has already saved the change when it answers (e.g. the schedules) needs no `isApplied`: the record is loaded once.
- When every value has an endpoint of its own, only send the requests of the values that have been changed, as `IdentityGeneral.vue` does, and disable
  Save while nothing has been changed.
- The interceptor of the APIs *returns* the error when a session has expired, rather than throwing it. `change` handles this; a request that
  is sent in another way has to check `isAxiosError(response)`.
- Assign and unassign related records with `useAssignments` and `AssignmentTable`, which change one item at a time and show which are still being
  processed. It needs the `/{id}/status` and `/availability` endpoints. When these are the endpoints of the item rather than of the record, `path` is a
  function, as in `RoleIdentities.vue`. A value is shown in another way with an `#item.{key}` slot, as in `RolePermissions.vue`.

### Adding

The drawer uses `useDrawerForm`. Its button is only labelled "Save" (`save`), never "Save and continue", even though the new record is opened
afterwards. In `registered`, wait until the new record can be loaded, and use `router.replace` to continue in the management view: at the
section that has to be completed next, or General when there is none. Send the id of the new record with the request when the API accepts
one, since the page then knows which record to open. Return `false` when the record is not available in time, or may not be opened by the user;
the drawer is then closed.

### View

View shows the same sections as Edit, by using the same components, but nothing can be changed:

- `getRecordRoutes` adds `/{records}/{id}/view/{section}` next to `/{records}/{id}/{section}`, and sets `isViewing` in the `meta`.
- `s-read-only` makes the fields read-only and hides `s-btn-alert`. Everything else that changes something has `v-if="isChangeable"` of
  `useRecord`: buttons to add, remove or save, fields that only exist to make a change, hints about changing, and `:clearable` on a Vuetify field, since a
  read-only field can still be cleared. `change` does nothing while viewing.
- A section with only an action (e.g. the password) is `isManageOnly`, and has no address to view it. Leave it out of the `sections` of the
  management view when `isViewing`.
- Links to another section use `getSectionRoute` of `useRecordRoutes`, so that a record that is being viewed stays that way.
- A section that loads data of its own may only use endpoints that require the view permission.

### Routes and permissions

```ts
children: [
  { path: "role", name: "role", component: /* the drawer, to add */, meta: { permission: getRegisterPermission(Permissions.Roles) } },
  ...getRecordRoutes({
    name: "role",
    component: () => import("../views/Access/RoleManagement.vue"),
    permissions: { View: Permissions.Roles.View, Manage: Permissions.Roles.Manage },
    sections: [
      { path: "general", component: () => import("../views/Access/RoleGeneral.vue") },
      { path: "permissions", component: () => import("../views/Access/RolePermissions.vue"), permissions: { Manage: Permissions.Permissions.View } },
    ],
  }),
]
```

- **`Register` is only ever used on `POST` verbs that register a new record**, since it explicitly allows a caller to register, but not to
  manage. `Manage` also permits registering, so use `getRegisterPermission` (from `@/permissions`), which accepts either. Changing a record requires
  `Manage`, and removing it requires `Remove`. The Portal follows this rule for every button and route.
- Look up the permission that the API requires for every endpoint that a section uses. Where it differs from the rule, keep to the rule in the
  Portal, and report the endpoint, since the API then has to be changed too. Shuttle.Access has followed the rule since 2026-12-31.
  Do not change another repository without being asked.
- `permissions` of a section are required **in addition to** those of the record, separately for `View` and `Manage`. Declare them when its endpoints require
  something else.
- An array of permissions means that every one is required; use `{ anyPermission: [...] }` when any one of them is sufficient.
- Some permissions only apply in the system tenant (see `hasPermission` in `src/stores/session.ts`). Use `{ tenantPermission: "..." }` for one that is
  checked in the tenant of the session. When a section can be changed in any tenant but others cannot, the record has the tenant permission, and the
  others add the plain one, as the identity routes do.
- Do not repeat these checks in the management view: the router refuses the address, and `s-sections` only lists the sections whose routes
  are permitted. What depends on the record itself (e.g. whether the identity belongs to the tenant) is checked in the list and in the section.
- A record without `Manage` in `getRecordRoutes` can only be viewed.
- A user who could open a sub-page with only its own permission would lose access when it becomes a section: report that first.

In the list, hide rather than remove the `s-list-view`, so that its filters and search survive:

```vue
<s-list-view v-show="!isManaging" ... />
<router-view v-if="isManaging" />
<s-drawer v-else />
```

with `const isManaging = computed(() => !!route.params.id)`.

- Search for the old route names and paths in `src` (`router.push`, `:to`, `href`) and in the `Pendel` repository, and update them. Report every address
  that changed.
- **A section with a list and drawer of its own** needs care: the drawer store has a single `parentPath` and `refresh`. The section
  has to initialize it with its own path, and the list has to initialize it again once the record is closed. The parameter of the
  nested record may not be called `id`, which belongs to the managed record.

## 3. Do not forget

- **View-only users** only have View, without Edit and the add button. A detail that is left out of the list has to be shown there.
- **Other tenants.** Check the page in the system tenant and in another one, since the menu, the actions and the sections differ.
- **Narrow screens.** `s-sections` becomes tabs, and `s-list-view` shows the cards.
- **Texts** go in `src/locales/en.json`, in alphabetical order. Reuse existing keys, and remove keys that are no longer used.
- **Styling** is Vuetify components with Tailwind utilities, as in the reference files.
- **Dates** use the "At" convention, with "From (inclusive)" and "To (exclusive)" in filters.
- **Documentation.** Check whether the `Pendel` repository describes the steps of the page, and report what has to be updated.
- **Clean up.** Remove components, composables, types and routes that nothing uses any more. `s-filter-bar`, `s-find-in-results`, `s-clear-filters`
  and `useFilterBar` stay until the last page has been converted, and are removed with it.
- **Pages that are not lists of records** (dashboard, sign-in, the tenant and event store selection) are left alone.
- **Broadsheet.** This layout was ported from the `broadsheet-record-pages` skill of Intellify.Broadsheet. Its support access (`b-support-access`, `isOwnTenant`,
  `supportScope`) has no counterpart in the Portal, and is not to be added.

## 4. Verify

1. Run these at the same time: `npx vue-tsc --build`, `npx eslint` on the changed folders, and `npx vite build` with an `--outDir` outside of
   the repository. Avoid `npm run lint`, which fixes files that were not part of the change.
2. Check in the browser on `localhost` only. The front-end usually already runs on `http://localhost:3005`; do not stop it. Check:
   - the table and cards, light and dark, and phone width (cards, and no table option);
   - every filter, preset and option, and find by a combined value;
   - add a record; edit it, move between the sections, save, and leave with unsaved changes;
   - view every section, and find nothing that can be changed;
   - use only the view permission, and find no edit, add or sections that are not permitted, also by address;
   - close the record, and find the filters as they were; open a section by its address; the browser's back button; a record that does not exist;
   - the status switch, on and off, and the selection, where the page has them.
3. Limit scripts in the page to the `main` element. The profile drawer is always in the page, off-screen, and has a "Change" button for the password
   of the *signed-in* identity.
4. Follow the sign-in conditions in `D:\development.github\CLAUDE.md`. A reload signs the session out, since the tokens are only held in memory. Make changes
   to a record that was added for the test, and remove it afterwards.
5. Do not commit. List untracked files, and suggest `git add` for them before the `git commit` command: `git commit -a` leaves new files
   out, and the pushed branch then no longer builds.

Report per page: the combined columns, the sections with their permissions, sorting or columns that were lost, changed addresses, endpoints whose
permission differs from the rule, and what was not verified. Update the row of the page in [references/pages.md](references/pages.md).
