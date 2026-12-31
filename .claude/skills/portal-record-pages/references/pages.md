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
| Access/Permissions | yes | name + description | General (rename, description) | Status with the active switch. Upload, download and the selection of rows stay on the list. The description route requires `Identities.Manage`, which looks like a mistake. |
| Access/Clients | yes | name + client id | General, Configuration (`PUT`), Redirect URIs, Post-logout redirect URIs, Secret | Status with the active switch (`1` active, `2` inactive). The expanded tabs become sections. Clicking the client id filters by it. The secret is an action, so `isManageOnly`. |
| Access/Tenants | yes | name + id | General | Status with the active switch (`1` active, `0` inactive). No endpoint was found that changes the name, so General may only be able to show the details, and Edit may then have nothing to change. |
| Scheduling/Schedules | yes | name + cron expression | General | Three `PATCH` endpoints (name, cron expression, inbox work queue URI), which have been processed when they answer. Date filters are precise to the minute. |
| Workflow/States | yes | see the headers | General (`PUT`), Items | The expanded items become a section. Expire remains a row action. Has `maximumRows`. |
| Recall/Projections | no | see the headers | General (`POST /projections`), with the failure message | Editing sends the whole record, including the failure message, since the request replaces every column. The item is identified by `name`. There is only a `View` permission (`recall://default/projections`). Clearing deferred items stays on the list. |
| Abacus/Arguments | yes | none | General (rename), Values | See "Abacus" below. |
| Abacus/Algorithms | yes | none | General (rename), Operations, Constraints | See "Abacus" below. |
| Abacus/Matrices | yes | row argument + column argument, only when labelled | General, Grid | See "Abacus" below. The grid is wide: check that it fits next to the navigation. |
| Abacus/Tests | yes | none | General, Arguments | See "Abacus" below. Run remains a row action. |

### Permissions to correct along the way

`Register` is only for registering with `POST`. These routes, and the add buttons that lead to them, required `Manage` to add a record: Permissions
and Tenants (Roles has been corrected). They change to `Register` when the page is converted. The scheduling, workflow and Abacus permissions have no `Register`, so adding
keeps using `Manage` there; do not invent a permission that the API does not have.

`POST /v1/roles` does not require `Roles.Register`, but `Tenants.Manage`. The Portal follows the rule and shows the button with `Roles.Register`, so
adding a role fails without `Tenants.Manage` until the API has been changed.

### Abacus

- There is only a `Manage` permission, so use it for both `View` and `Manage` of the record routes.
- The searches have no filters, so the pages have no filter bar today. `s-list-view` then only offers "Find in loaded results": pass an empty list of
  filters, and check what the bar shows.

## Records that are only viewed

These have a View page with sections, without Edit. Their record routes have no `Manage`.

| List | By id | Combined columns | Sections | Notes |
| --- | --- | --- | --- | --- |
| Access/Sessions | no | see the headers | Permissions, Tokens | Remove and "remove all" stay on the list. |
| Access/TenantAccessGrants | yes | see the headers | General (the expanded details) | Has presets (active, outstanding, all) and `maximumRows`. Revoke remains a row action, or becomes an action of the page. |
| Access/TenantAccessLog | no | see the headers | General (the expanded details) | `maximumRowsKey` is `pageSize`. Has a date range. |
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
