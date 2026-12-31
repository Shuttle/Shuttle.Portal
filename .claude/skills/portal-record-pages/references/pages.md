# Inventory of pages

Taken on 2026-12-31. The combinations and sections are suggestions from the headers, routes and requests: confirm each against the page, its types
and the API. Mark a row as done once it has been converted. Every record has View and Edit unless the table says otherwise, and always the
section navigation, also when General is the only section.

"By id" is whether an endpoint that loads a single record was found, which `provideRecord` needs. Where there is none, propose the endpoint, or
decide with the user how the record is loaded.

## Records that are changed

| List | By id | Combined columns | Sections | Notes |
| --- | --- | --- | --- | --- |
| Access/Identities | yes | done | done (General, Alternate names, Tenants, Roles, Sign in, Password) | The reference. |
| Access/Roles | yes | none | done (General, Permissions, Identities) | The first page with a selection of rows. Upload and download are in the `#actions` slot. Assigning an identity uses the endpoints of the identity, so `path` of `useAssignments` is a function. |
| Access/Permissions | yes | done (name + description) | done (General) | There are three statuses: the switch is for active and inactive, and a permission is removed by a row action, after which it remains in the list and can be activated again. |
| Access/Clients | yes | done (name + client id) | done (General, Redirect URIs, Post-logout redirect URIs, Secret) | The display name is part of the configuration (`PUT`), so General has both. Two sections use the same component, with the `props` of the section. A new secret is only shown once, so the drawer stays open until it has been closed. |
| Access/Tenants | yes | done (name + id) | done (General) | Only has View, since no endpoint changes the name. |
| Scheduling/Schedules | yes | name + cron expression | General | Three `PATCH` endpoints (name, cron expression, inbox work queue URI), which have been processed when they answer. Date filters are precise to the minute. |
| Workflow/States | yes | see the headers | General (`PUT`), Items | The expanded items become a section. Expire remains a row action. Has `maximumRows`. |
| Recall/Projections | no | see the headers | General (`POST /projections`), with the failure message | Editing sends the whole record, including the failure message, since the request replaces every column. The item is identified by `name`. There is only a `View` permission (`recall://default/projections`). Clearing deferred items stays on the list. |
| Abacus/Arguments | yes | none | General (rename), Values | See "Abacus" below. |
| Abacus/Algorithms | yes | none | General (rename), Operations, Constraints | See "Abacus" below. |
| Abacus/Matrices | yes | row argument + column argument, only when labelled | General, Grid | See "Abacus" below. The grid is wide: check that it fits next to the navigation. |
| Abacus/Tests | yes | none | General, Arguments | See "Abacus" below. Run remains a row action. |

### Permissions to correct along the way

`Register` is only for registering with `POST`, which `Manage` permits as well. The routes and add buttons of Permissions, Tenants, Roles, Clients and
Identities have been corrected and use `getRegisterPermission`; keep that when a page is converted. The scheduling, workflow and Abacus permissions have no `Register`, so adding
keeps using `Manage` there; do not invent a permission that the API does not have.

### Abacus

- There is only a `Manage` permission, so use it for both `View` and `Manage` of the record routes.
- The searches have no filters, so the pages have no filter bar today. `s-list-view` then only offers "Find in loaded results": pass an empty list of
  filters, and check what the bar shows.

## Records that are only viewed

These have a View page with sections, without Edit. Their record routes have no `Manage`.

| List | By id | Combined columns | Sections | Notes |
| --- | --- | --- | --- | --- |
| Access/Sessions | no | done (identity + description) | done (Permissions, Tokens) | Loaded with a search by id. The tokens are only shown in the system tenant. |
| Access/TenantAccessGrants | yes | done (scopes + access) | done (General) | A preset that is not selected sets `undefined`, since `false` would be seen as a filter. |
| Access/TenantAccessLog | no | done (operation + scope) | done (General) | The API cannot search by id, so the list passes `find` to the page, and only an entry that the list has loaded can be opened. |
| Workflow/Processes | yes | see the headers | General, Items, Messages | Has presets with icons, many filters and `maximumRows`. Clone, abandon, continue and copying the id stay row actions, and add, abandon and message keep their drawers. |
| Recall/Events | no | see the headers | General (the expanded details) | Has presets, options, selection and `maximumRows`. Deleting and rebuilding stay on the list. |

## Lists only (part 1)

| List | Notes |
| --- | --- |
| Workflow/Semaphores | Is only removed, and has nothing more to show. Has `maximumRows`. |

## Decide with the user first

- `Deadbolt/Secrets`: the vault is decrypted in the browser, and has no endpoint that searches, so `useSearchList` does not fit.

## Left alone

`Dashboard`, `Access/SignIn`, `Access/SignInCallback`, `Access/TenantSelection`, `Access/Password` (used with a token), `Recall/EventStoreSelection` and
`Workflow/ProcessContinuation` are not lists of records.
