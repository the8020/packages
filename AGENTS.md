Parent DOX: [8020 workspace](../AGENTS.md).

Framework source:
[agent0ai/dox/AGENTS.md](https://github.com/agent0ai/dox/blob/765ae4ac02cc884eefcd41a3d0f71941721adb89/AGENTS.md).

# DOX framework

- DOX is highly performant AGENTS.md hierarchy installed here
- Agent must follow DOX instructions across any edits

## Core Contract

- AGENTS.md files are binding work contracts for their subtrees
- Work products, source materials, instructions, records, assets, and durable
  docs must stay understandable from the nearest applicable AGENTS.md plus every
  parent AGENTS.md above it

## Read Before Editing

1. Read the root AGENTS.md
2. Identify every file or folder you expect to touch
3. Walk from the repository root to each target path
4. Read every AGENTS.md found along each route
5. If a parent AGENTS.md lists a child AGENTS.md whose scope contains the path,
   read that child and continue from there
6. Use the nearest AGENTS.md as the local contract and parent docs for repo-wide
   rules
7. If docs conflict, the closer doc controls local work details, but no child
   doc may weaken DOX

Do not rely on memory. Re-read the applicable DOX chain in the current session
before editing.

## Update After Editing

Every meaningful change requires a DOX pass before the task is done.

Update the closest owning AGENTS.md when a change affects:

- purpose, scope, ownership, or responsibilities
- durable structure, contracts, workflows, or operating rules
- required inputs, outputs, permissions, constraints, side effects, or artifacts
- user preferences about behavior, communication, process, organization, or
  quality
- AGENTS.md creation, deletion, move, rename, or index contents

Update parent docs when parent-level structure, ownership, workflow, or child
index changes. Update child docs when parent changes alter local rules. Remove
stale or contradictory text immediately. Small edits that do not change behavior
or contracts may leave docs unchanged, but the DOX pass still must happen.

## Hierarchy

- Root AGENTS.md is the DOX rail: project-wide instructions, global preferences,
  durable workflow rules, and the top-level Child DOX Index
- Child AGENTS.md files own domain-specific instructions and their own Child DOX
  Index
- Each parent explains what its direct children cover and what stays owned by
  the parent
- The closer a doc is to the work, the more specific and practical it must be

## Child Doc Shape

- Create a child AGENTS.md when a folder becomes a durable boundary with its own
  purpose, rules, responsibilities, workflow, materials, or quality standards
- Work Guidance must reflect the current standards of the project or user
  instructions; if there are no specific standards or instructions yet, leave it
  empty
- Verification must reflect an existing check; if no verification framework
  exists yet, leave it empty and update it when one exists

Default section order:

- Purpose
- Ownership
- Local Contracts
- Work Guidance
- Verification
- Child DOX Index

## Style

- Keep docs concise, current, and operational
- Document stable contracts, not diary entries
- Put broad rules in parent docs and concrete details in child docs
- Prefer direct bullets with explicit names
- Do not duplicate rules across many files unless each scope needs a local
  version
- Delete stale notes instead of explaining history
- Trim obvious statements, repeated rules, misplaced detail, and warnings for
  risks that no longer exist

## Closeout

1. Re-check changed paths against the DOX chain
2. Update nearest owning docs and any affected parents or children
3. Refresh every affected Child DOX Index
4. Remove stale or contradictory text
5. Run existing verification when relevant
6. Report any docs intentionally left unchanged and why

## User Preferences

When the user requests a durable behavior change, record it here or in the
relevant child AGENTS.md

## Child DOX Index

- [i18n/AGENTS.md](i18n/AGENTS.md): Complete built-in-language presentation
  catalogs.

This root retains repository-wide contracts and files outside the child scopes
below.

- [cbus/AGENTS.md](cbus/AGENTS.md): Declare the public `packages.*`
  administrative commands.
- [programs/AGENTS.md](programs/AGENTS.md): Expose package catalog,
  desired-version, repository, and synchronization commands.
- [tables/AGENTS.md](tables/AGENTS.md): Describe desired and active packages
  plus durable activation and hook history.
- [types/AGENTS.md](types/AGENTS.md): Define shared package and program
  metadata, source/version fields, searchable value help, and administration
  links.
- [vendor/AGENTS.md](vendor/AGENTS.md): Pin and bundle both existing TOML
  parsers with original types and licenses.

# Purpose

- Own the desired and active first-party package catalog plus durable package
  activation and hook history.
- This file is the root contract of the independent `the8020/packages`
  repository.

# Ownership

- Own authored schemas and administrative command programs for packages,
  activation batches, activation members, and hook runs, plus reusable package
  and package-program reference fields, program metadata, and shared command
  argument helpers.
- Do not own Git worktrees, schema DDL, application tables, services, or the
  kernel's built-in `_8020_*` catalog.

# Local Contracts

- `version.ts` exposes only an installed package's checkout commit and modified
  flag for ordinary diagnostic presentation, without package-view permission. It
  uses local native repository inspection, never the remote-fetching version
  history API. Paths, remotes, credentials and history remain behind the
  existing administrative APIs and their permissions.

- `vendor/` owns the committed external TOML bundles and original type
  entrypoints; `deno task bundle` regenerates them before publication. Program
  manifests keep smol-toml; `toml.ts` exposes the unchanged standard TOML parser
  for service and authorization declarations. Application modules remain
  ordinary imports.

- Package `declarations/` files describe shared capabilities for developers and
  discovery tools. `auth.toml` maps authorization keys to descriptions;
  `events.toml` maps published event names to descriptions including payload and
  timing. Both use quoted TOML keys. They are advisory, separate from executable
  `events/*.toml` subscriptions, and add no kernel validation or discovery
  rules.

- `src/admin.ts` is the application-facing package API shared by command
  programs and UUI. Reads require `the8020.packages.package.view` with the
  package ID: `inspect`, `versions.list`, `index.inspect`, `repository.inspect`
  and `repository.status` check it; `list`, `index.list`, `repository.list` and
  `listPrograms()` keep only viewable packages through auth's unaudited `filter`
  (`viewablePackages`). Source inspection on test and production uses the target
  package identity at the development adapter. It checks the declared
  `packages.package.*` and `the8020.packages.repository.edit` permissions before
  native mutations. Values are canonical package IDs; synchronizing the entire
  index checks value `*`. Reads use typed kernel APIs; selected inspection adds
  package-owned program metadata. Native command recovery remains independent
  and package commands run as system. `declarations/auth.toml` documents keys.
- Source inspection accepts an optional global secret name for private
  repositories. Naming one requires `the8020.packages.package.edit` on the
  package ID derived from the URL's final two path segments, the same authority
  as storing that secret on the package; public inspection on dev uses the
  upstream URL. The value is resolved only by the kernel and never returned.

- Development uses local sources and configured upstream Git. On test and
  production, inspection, fetch, version selection, install, checkout and pull
  use authenticated development Git. Selecting a version records its exact
  commit. Sync compares the desired state with the receipts of enabled nodes and
  the current node. Only selected node/package rows are applied. Confirmed
  upstream repair accepts an explicit source and upstream credential. Applying
  it records a deployment run. Native recovery remains independently available.
- Repository fetch uses the same authorized API and refreshes available
  refs/tags without changing desired or active versions. Installation and
  explicit version application retain an attached Git branch; branch state
  remains native Git metadata, and the catalog continues to record exact
  commits.

- `commands.ts` provides `parseCommandArguments` and `requiredCommandArgument`
  for package command programs. It preserves raw positional text and raises the
  SDK's structured `invalid_arguments` errors.
- `programs.ts` owns program manifest schema, descriptions, discovery/UI flags,
  and default layout metadata. It reads bounded real TOML without importing
  program code. `listPrograms()` enriches native ready executable records; UUI
  discovery and loading share `readProgramManifest`.
- Program manifests accept strict `[scaling]` (`concurrency_per_worker`,
  `maximum_workers`, `worker_keep_alive`) and `[placement]` (`sandbox_group`,
  `workers_per_sandbox`). Counts are positive integers except maximum 0 means
  unlimited. Keepalive uses service duration units, including `"0s"`. Native
  execution owns defaults and limits; discovery and UUI remain independent.
- Program manifests may declare `shortcut`: 1–20 ASCII letters, digits, `_` or
  `-`, starting with a letter or digit. Metadata exposes uppercase codes;
  matching is case-insensitive. Standalone first-party UUI programs declare
  their defaults in their manifests. UUI owns lookup, collisions and personal
  overrides; native execution remains independent.
- `widgets.ts` owns the Home tile format. Each package may hold
  `widgets/<name>.toml` (one tile: `schema = 1`, `title`, optional
  `description`, `icon` as a Material Symbols name, `category` as lowercase
  `/`-separated keys, `order`, required `[open]` with `program` and optional
  string `arguments`, optional `[data]` with a program, arguments and `refresh`
  of 10–3600 seconds, and optional `[visible]` with either an exact action
  `permission` (no patterns) or `public = true`) and `widgets/categories.toml`
  (category keys with `title`, optional `icon` and `order`). TOML texts remain
  English source; `localization.ts` resolves their package-owned catalog keys
  for display. Unknown keys or invalid values reject only that file as a
  reported problem. Categories merge by key across packages: the first package
  in ID order defines each value. Reads are bounded and load no code.
- Native program records contain no application metadata. Metadata errors are
  reported separately as `metadata_error`, retaining native identity/validity
  and healthy catalog entries. Invalid metadata offers no interactive launch;
  native program execution remains independent. `src/admin.ts` enriches selected
  package inspection through this same reader.
- Exact active commits and activation phases are durable database state.
- Hook completion is at-least-once and therefore records attempts and success
  independently for each package and hook.
- Package source paths remain derived node-local state and are never stored as
  authoritative shared paths.
- Semantic package/program fields carry ordinary Zod string schemas and server
  callbacks. Package value help searches the catalog table in bounded pages;
  program value help searches the enriched ready-program catalog and returns
  only the requested page. Lazy open callbacks call the owning admin-core UUI
  entrypoints. Field imports perform no runtime work.
- Flat `cbus/commands/*.toml` declarations use a required `command` field for
  the complete public name; filenames are arbitrary. They map visible
  `packages.*` commands to non-discoverable ordinary programs. Programs parse
  raw string arguments and report intentional input errors structurally before
  calling typed kernel package operations; synchronization may consume only its
  execution-scoped optional Git token.
- `packages.delete <package-id> --confirm` delegates to the shared kernel
  deletion API. It removes installed source and retires the live package/table
  catalog while retaining table data and activation history.
- `src/transfer.ts` owns the portable package list (`schema: 1`; package ID, Git
  source, exact running commit, a remote tag only when it points at that commit,
  and a secret name, never its value) shared by `packages.export`,
  `packages.import` and admin-core screens. Export fetches each package through
  the authorized API and blocks it when it is not active, has no remote, or its
  running commit is neither a remote reference nor an ancestor of one; any
  blocked package withholds the whole list. The listed package ID is the target
  name as installed in the source system; the Git URL is only where the code
  comes from, so a URL deriving another name (including letter case) is not an
  error. `verifyExportEntry` checks one package so screens can report progress.
  Import previews new/same/different/local rows without contacting remotes,
  writes `index.set` under the listed package ID, pins the exported commit,
  never overwrites a local package, changes a different version only with
  explicit overwrite, and may synchronize the imported packages once. Import
  does not opt into replacing displaced local work; only the explicit
  non-preview synchronization command requests recovery on development. On
  development an installed imported or unchanged package without a Git remote
  gets `origin` set to the listed source, so it can be fetched, pushed and
  exported again. Dependencies ignore platform `the8020/*` packages and never
  block export: `missingDependencies` reports listed packages whose dependencies
  the list lacks (`packages.export --check` and a blocked export return them as
  `missing_dependencies`), and `withDependencies` appends missing ones
  transitively (`packages.export --with-dependencies`).
- `src/dependencies.ts` derives a package's dependencies from its code: other
  packages imported through `/p/<namespace>/<package>/` (static, side-effect,
  re-export and literal dynamic imports) in source files outside tests (`_test`,
  `.test`, `_e2e`, `_fixture`, `_scenarios`, `_bench`), `.git`, `node_modules`
  and `public`. Manifests declare no dependencies and no versions.
  `packages.dependencies(id)` validates the ID, requires view permission and
  reads the active tree under `/workspace/packages`; computed imports are not
  detected.
- Synchronization accepts `--schema` for a read-only candidate plan and
  `--force table-id.column[,table-id.column]` for exact incompatible-cell
  NULL/default consent. Either requires one explicit package; normal application
  permission/development-role checks remain. Native recovery and production
  deployment use the same DB policy, cleanup-first repair and committed-receipt
  recovery, not a second schema implementation. Force never authorizes package
  deletion or trim.

# Work Guidance

- Build only what the request and established contracts require. Before adding a
  mechanism, identify that need and why existing owners or standard tools cannot
  meet it. Do not invent stronger guarantees for hypothetical cases. Remove
  unsupported additions at closeout; agent-written tests and DOX do not
  authorize them. Preserve required correctness, security, and data integrity.

- Keep package catalog and activation-history responsibilities separate from
  application features. Reuse ordinary programs, hooks, and typed kernel
  operations; native Git and source publication remain kernel foundations, not a
  second application workflow.
- Keep desired versions, active commits, and hook attempts authoritative in
  their database owners. Local paths and discovery indexes are derived; bound
  inspection and verify publication failures across the package/kernel boundary.

## UI Rules

- Do not add explanatory helper copy that restates what the control already
  implies (e.g. "optional", "works without selection", "failure falls back to
  X"). Prefer clear labels and option text; surface status in results when
  needed, not as instructional paragraphs under every field.
- Keep UI copy concise. Avoid tutorial-style descriptions unless the user
  explicitly asks for onboarding help.

# Verification

- `version_test.ts` checks the exact local lookup and narrow public projection.

- Run package tasks inside an 80|20 Deno workspace; its root config supplies
  platform imports. The package config owns dependencies and tasks.

- `deno task check` formats, lints, and type-checks fields, tables, and
  programs.
- `deno task test` verifies command parsing/errors, bounded program metadata
  reads, catalog/inspection composition without importing programs, table
  descriptors, identities, bounded Git field lookup/customization, and
  dependency detection from imports. Tests use temporary files with read/write
  permission.

## Metadata localization

- `localization.ts` resolves displayed package/program/service/widget/category
  and advisory authorization text in the current invocation. Parsers retain
  literal TOML as source; catalog keys follow the local i18n contract. No kernel
  policy or persisted manifest values depend on the selected language.
