# ToDoozy — Feature Reference

Complete feature inventory grouped by category. Each entry covers what it does, how it works technically, and current status.

---

## Task Management

### Task CRUD
- Create tasks via inline add-task input at the top of any list; supports smart input parsing
- Edit via detail panel (autosave 1s debounce on title and description)
- Complete by clicking the status button; `completed_date` auto-set when done status applied
- Archive/unarchive via context menu; archived tasks live in the Archive view
- Delete with confirmation; Shift+Delete bypasses confirmation; undo toast with 5s window
- **Status:** Complete

### Subtasks & Hierarchy
- Parent/child relationship via `parent_id` foreign key
- Expand/collapse chevron on any parent task; progress bar (done/total count)
- Subtask count badge on parent rows
- Sortable within parent; cascade delete when parent deleted
- Drag-and-drop: drop in top 20% = reorder above, middle 60% = make subtask, bottom 20% = reorder below
- **Status:** Complete

### Task Fields
- Title (autosave 1s), Status (dynamic from project), Priority (5 levels), Labels, Due date + optional time, Reference URL, Smart Recurrence (structured picker with validation + preview), Snooze presets
- `is_in_my_day`, `is_archived`, `is_template`, `parent_id`, `sort_order` flags
- `completed_date` auto-set; due-date rescheduling follows [Snooze](HELP.md#snooze)
- **Status:** Complete

### Bulk Selection
- Click to select; Shift+click for range; Cmd+click for additive
- Selected tasks show accent background (12% opacity) + accent border (15% opacity)
- Bulk actions via BulkContextMenu: status change, priority, labels, delete, copy, drag to project
- **Status:** Complete

### Multi-select Drag to Project
- When multiple tasks are selected, drag overlay shows count badge
- Drop onto any project in sidebar nav to move all selected tasks to that project in one action
- Undo toast with 5s window for bulk moves
- **Status:** Complete (2026-03-22)

### Copy Tasks to Clipboard
- Cmd+C copies selected task titles; single task as plain text, multiple as `- item` markdown list
- Also available in context menu
- **Status:** Complete

---

## Views & Navigation

### Sidebar
- Always expanded (collapse removed); light/dark theme toggle replaces the old collapse button
- PROJECTS section lists all projects with task counts; drag-reorder in project settings
- Top section: My Day (Cmd+1); Bottom section: Archive, Templates, Stats in footer
- Settings gear button at bottom
- Droppable targets: dragging a task onto a nav item moves it to that view
- Show/hide and reorder nav items in Settings; keyboard shortcuts (Cmd+1, Cmd+2, etc.) update dynamically to match visible items
- **Status:** Complete (updated 2026-04-04, Story #52)

### My Day View
- Cross-project view: tasks that are `is_in_my_day = true` OR `due_date = today`
- **Auto-add by due date:** Tasks with a due date matching today are automatically included in My Day
- **Done today filter:** My Day shows a separate section for tasks completed during the current day
- Tasks grouped by project buckets, each bucket showing the project's status sections
- Supports both list and kanban layout
- **Status:** Complete (updated 2026-04-08, Story #55)

### Calendar View
- Cross-project view showing all non-archived, non-template tasks with a due_date
- Monthly grid: 7-column Mon–Sun layout, navigate months with arrow buttons
- Weekly view: 7-day horizontal columns with more vertical space
- Toggle between month/week persisted via settings store (`calendar_layout` key)
- Today highlighted with accent color/border
- Overdue tasks (past due, not done) show in red; done tasks show strikethrough + muted
- Each task shows project color dot + title (truncated)
- Click task → select + open detail panel; drag between days → update due_date
- Right-click → context menu (same as other views)
- Sidebar shortcut: ⌘2
- **Status:** Complete

### Saved Views / Smart Lists
- Create custom saved views with persistent filter configurations
- Filter by labels, priorities, statuses, due dates, and keywords
- Saved views appear in the sidebar for quick one-click access with colored dots
- Full TaskRow component with all task info (status, labels, priority, due date, timer, subtasks, recurrence)
- Multi-sort: stackable sort rules (Priority, Due date, Status, Created, Updated, Title, Project, Custom)
- Sort persisted per saved view in filter_config JSON
- Context menu, inline editing, and bulk selection all work in saved views
- Filter criteria persist across sessions
- **Status:** Complete (2026-04-04, Story #53)

### Stats Dashboard
- Productivity stats view with visual analytics powered by Recharts
- Completion trends, priority distributions, and productivity insights
- Cross-project analytics for all tasks
- **Clickable KPI cards:** Each KPI card drills down into a filtered task list when clicked
- **Enhanced charts:** Streaks displayed at top, priority/project breakdown charts, day-of-week activity chart
- **Status:** Complete (updated 2026-04-12, v1.2.0)

### Per-Project Views
- Each project in the sidebar has its own task list
- Tasks grouped by status sections (ordered: not-done first by `order_index`, done last)
- Per-project layout memory (list vs. kanban persists per project)
- **Status:** Complete

### Archive View
- All archived tasks across all projects
- Full task row interactions (click to open detail, context menu)
- **Status:** Complete

### Templates View
- Lists all task templates and project templates with search
- Save as Template via context menu; Use Template with project picker
- **Status:** Complete

### Kanban Toggle
- Cmd+L switches between list and kanban in My Day and per-project views
- Columns generated dynamically from project statuses
- Dragging between columns changes `status_id`
- Task cards show priority, labels, due date, assignee avatar
- **Status:** Complete

---

## Detail Panel

### Panel Layout
- Resizable (bottom/side position toggleable in settings)
- Opens on task click; Escape closes and restores focus to the triggering task row
- **Status:** Complete

### Rich Text Editor (Tiptap)
- Replaced markdown textarea with Tiptap WYSIWYG
- Content stored as Markdown via `tiptap-markdown`
- Fixed toolbar: Bold, Italic, Strikethrough, Code, Link, Heading, Lists, Checklist, Code Block, Attach
- Floating bubble toolbar appears on text selection
- Slash commands: `/h1`, `/h2`, `/bullet`, `/numbered`, `/checklist`, `/code`, etc.
- Cmd+K for link editing with inline popover
- Image paste: images pasted inline into editor
- Interactive checklists (click to toggle)
- 1s autosave debounce
- **Status:** Complete

### File Attachments
- Setup, storage, opening, removal and Undo: see [File Attachments](HELP.md#file-attachments).
- Attachment cards below description: file type icon + truncated filename
- Local byte retention and task-deletion cleanup follow [PurgeService](src/main/services/PurgeService.ts).
- **Status:** Complete (2026-03-22)

### Smart Recurrence Picker
- Structured picker replaces free-text input: Every [N] [days/weeks/months/years]
- Presets (Daily/Weekly/Monthly) expand picker pre-filled with today as reference
- Weekly: 7 day-of-week toggle buttons (M T W T F S S)
- Monthly: "On day [N]" or "On the [1st-last] [weekday]" (ordinal mode)
- Yearly: month dropdown + day input
- Fixed / After completion toggle (after-completion hides day pickers)
- Optional end date via "Ends: On date" with date picker
- Live preview line in accent color: "→ Every 2 weeks on Mon, Wed (next: Apr 14)"
- Completing a recurring task auto-creates a clone with next due date, reset subtasks, and copied labels
- Toast notification on clone creation with "Go to task" action
- Task row shows repeat icon (↻) with tooltip showing human-readable rule
- Context menu presets with smart defaults + "Custom..." to open detail panel
- Setting recurrence on a dateless task auto-sets due date to today
- Canonical storage format: `every:N:unit[:details][|until:YYYY-MM-DD]`
- Shared `recurrenceUtils.ts` with parse, serialize, describe, getNextOccurrence, isValid
- **Status:** Complete (2026-03-31)

### Snooze
- Presets and due-date behavior: see [Snooze](HELP.md#snooze).
- **Status:** Complete

### Task Reference URL
- Each task has an optional `reference_url` field for linking to external resources (PRs, docs, tickets, etc.)
- Detail panel shows an editable URL input below the title; URLs auto-prefix `https://` if no protocol is provided
- Task rows display a clickable reference icon; see [Task Details](HELP.md#task-details) for web and local-file handling.
- Autosave with 1s debounce; X button to clear the URL
- **Status:** Complete (2026-03-30, Story #34)

### Activity Log
- Timeline of task changes (create, update, status change, etc.)
- Stored in `activity_log` table with user, action, metadata
- **Status:** Complete

---

## Drag & Drop

### Within a Project
- @dnd-kit with PointerSensor (8px threshold) and KeyboardSensor
- Horizontal intent detection: distinguishes between reorder and nesting based on drag direction
- Full-row ghost rendering during drag for clearer visual feedback
- Drop intent by Y-position: top 20% = above (reorder), middle 60% = inside (make subtask), bottom 20% = below (reorder)
- Batch SQLite transactions for reordering
- **Status:** Complete (updated 2026-04-03)

### Cross-view Drag
- Drag task onto sidebar nav items (My Day, project) to move it there
- Multi-select drag: drag overlay with count badge; all selected tasks move together
- Undo toast after cross-project moves
- **Status:** Complete

### Kanban Column Drag
- Drag between kanban columns changes `status_id`
- **Status:** Complete

---

## Smart Input & Search

### Smart Input Parser
- Inline parsing in all task creation inputs (add-task rows, quick-add window)
- `@label` — assign or create label; popup suggests matching labels
- `p:priority` — set priority (e.g., `p:high`, `p:urgent`)
- `d:date` — set due date (e.g., `d:today`, `d:tomorrow`, `d:monday`, `d:Jan 15`)
- `r:url` — attach a reference URL (e.g., `r:https://github.com/...`)
- Popup suggestions for labels and priorities as user types
- Autocomplete ranks exact and prefix matches above substring matches
- **Natural language date & recurrence parsing:** Users can type dates naturally (e.g., "tomorrow", "next Monday", "in 3 days", "every 2 weeks") and they are automatically parsed into structured dates and recurrence rules. Works in all task input contexts.
- **Status:** Complete (updated 2026-04-11, Story #60)

### Command Palette
- Cmd+K modal; see [Search](HELP.md#search-command-palette) for search scope and remote refresh behavior.
- Operators: `p:high`, `l:work`, `s:done`, `due:today`, `has:subtasks` (combinable)
- Results show priority dot, badge, title, labels, status, due date
- "Include archived" checkbox to search across archived tasks
- Results show project name and archive indicator badges
- Max 12 results; click to select and open detail panel
- Escape closes
- **Status:** Complete

---

## Labels

### Global Labels
- Labels are global entities shared across all projects
- `project_labels` junction table links labels to projects; label picker shows only labels added to current project
- Creating a label matching an existing global name silently adds it to the project (with toast)
- **Status:** Complete (2026-03-22, Story #30)

### Label Management
- Label CRUD in Settings > Labels: name, color, usage counts (projects + tasks)
- Edit globally: name/color changes apply everywhere the label is used
- Delete: choose "Remove from project" (unlinks) or "Delete everywhere" (removes all task references)
- All destructive actions are red with undo toast
- **Status:** Complete

### Label Filtering
- Filter bar in every view: click a label chip to filter, click again to clear
- Filter only shows labels assigned to active (non-archived) tasks in the current project
- Hide/blur filter modes; auto-clears on view switch
- **AND/OR operator toggle:** Three-way toggle switches label filter logic between AND (task must have all selected labels) and OR (task must have any selected label)
- **Status:** Complete (updated 2026-04-08, Story #57)

### Expanded Filter System
- Filter bar supports priority, status, due date, and keyword filters in addition to labels
- Combine multiple filter types for precise task views
- **Exclusion filters ("is not"):** Every filter type (labels, status, priority, assignee, projects) supports an "is not" exclusion mode that hides tasks matching the selected criteria. Available in both the filter bar and saved views.
- **Status:** Complete (2026-04-04, Stories #46, #50)

---

## Priority System

### Priority Levels
- 5 levels: None, Low, Normal, High, Urgent
- Configurable colors per level
- **Status:** Complete

### Priority Visualizations (toggleable in Settings > Priorities)
- Color bar (1.5px left border)
- Badges (icon + label)
- Background tint (3%/6%)
- Font weight variation
- Auto-sort by priority within status sections
- Live preview in settings
- **Status:** Complete

---

## Projects

### Project CRUD
- Create via "+ New Project" in sidebar; name, shared vivid/pastel color picker, emoji icon
- Edit in project settings (name, color, icon)
- Delete project (with confirmation and task cleanup)
- Default "Personal" project auto-created on first login
- **Status:** Complete

### Project Areas / Folders
- Organize projects into areas/folders in the sidebar
- Group related projects together for a cleaner workspace
- Drag-and-drop projects into areas
- Collapsible area groups
- **Status:** Complete (2026-04-03, Story #49)

### Configurable Statuses
- Per-project status CRUD: name, color, type (not_started/in_progress/done)
- 3 defaults seeded: Not Started, In Progress, Done
- Deleting a status requires reassigning tasks to another status
- Status order: default first, middle by `order_index`, done last — enforced everywhere
- Drag-reorder in project settings
- **Status:** Complete

### Per-Project Auto-Archive
- Projects can be configured to automatically archive completed tasks after a configurable number of days
- Archived tasks move to the Archive view automatically
- Configured per-project in project settings
- **Status:** Complete (2026-04-08, Story #58)

### Project Archive & Restore
- See [Archive and restore a project](HELP.md#archive-and-restore-a-project) for owner permissions, member visibility and the persistent restore route.
- Archive view groups archived tasks under project headers with a "Project Archived" badge; hover reveals Restore / Delete buttons
- Shift+click on Delete skips the confirmation toast (when enabled in Settings → General)
- The default project can be archived too
- Archive intent is queued transactionally with local changes and has its own version, separate from metadata; newer individual task archive choices survive older project actions.
- **Status:** Complete (v1.7.0, Story #67)

---

## Theme System

- See [Themes](HELP.md#themes) for presets, customization, pastels, import/export and cross-device behavior.
- See [Color and typography](docs/design-system.md#color-and-typography) for token ownership, contrast derivation and duplicate-preset repair contracts.

---

## Context Menu

- Right-click any task for compact context menu
- Status row (dynamic from project statuses)
- Flyout submenus on hover (150ms delay): Priority, Recurrence, Labels, Snooze, Focus
- Pin/Unpin My Day, Add Subtask, Duplicate, Delete
- Smart viewport positioning; submenus open left/right based on available space
- Bulk context menu for multi-selected tasks
- **Status:** Complete

---

## Templates

### Task Templates
- Save any task as a template via context menu
- Templates are global across all projects
- Templates view with search; use via context menu or Templates view
- **Status:** Complete

### Project Templates
- Save a full project (tasks, statuses, structure) as a template
- Deploy via multi-step wizard: choose template, set project name/color, preview tasks
- Edit and delete project templates
- **Status:** Complete

### Template Wizard — Relative Due Date Offsets
- When saving a project as a template, the wizard asks whether to include due dates as relative offsets
- Due dates are stored as day offsets relative to a reference date (e.g., "+5 days", "+14 days")
- When deploying, the user picks a deploy/start date; actual due dates are computed from that date
- Tasks without due dates are unaffected
- **Status:** Complete (2026-03-30, Story #36)

---

## Timer (Pomodoro)

- Per-task timer triggered via play button on hover (task rows)
- Presets: 25/10/5 min (configurable in Settings > Timer)
- Tray countdown: active timer shown in menu bar
- Pause/resume/stop controls in timer overlay
- Break timer after session completion
- **Long break support:** Configurable long break interval and duration
- **Flowtime mode:** Open-ended focus sessions without a fixed timer — work until you want to stop
- **Session stats summary:** Post-session summary showing focus time, breaks taken, and productivity metrics
- Repetition/session mode (auto-repeat)
- Activity log entry on session completion
- Sound + system notifications
- **Cookie break gamification:** Flow timer rewards breaks with animated cookie treats. Cookie jar collection tracks treats earned, with streak tracking to encourage consistent healthy break habits
- **Status:** Complete (updated 2026-04-13, v1.3.0)

---

## System Features

### Global Quick-Add Window
- Cmd+Shift+Space (configurable) opens frameless floating window from anywhere on macOS
- Creates task in My Day; closes on submit, Escape, or blur
- Supports all smart input operators including `r:url` for reference URLs
- Description toggle for adding notes inline
- Refreshes project list and settings on every focus
- Window destroyed on close and recreated fresh; waits for theme confirmation before showing (no flash)
- **Status:** Complete

### Global App Toggle
- Cmd+Shift+B (configurable in Settings > General) shows/hides main window
- Persists across app restarts; works across macOS Spaces
- Requires auth session to open
- **Status:** Complete

### macOS Tray Icon
- Persistent menu bar icon with task badge count
- Left-click menu: My Day task list with complete/open actions
- Right-click: Quick Add, Open ToDoozy, Settings, Quit
- Close-to-tray behavior (window close hides to tray, doesn't quit)
- Dock icon click reopens main window
- **Status:** Complete

### Profile Settings
- New Profile tab in Settings for account management, split into Account and Password subtabs
- Account: read-only email, first/last name editor (1s-debounce autosave, offline retry via `profile_sync_pending`), "Saved Login on This Device" section
- Password: "Add Password Login" (OAuth users) / "Change Password" (detected via `user.identities` + `user_metadata.has_password`); forgot-password flow on the login screen via the `send-password-reset` Edge Function
- **Status:** Complete (v1.5.5–v1.7.0, Story #65)

### Saved Login Credentials ("Remember Me")
- Email saved to `saved-email.json`, password to the macOS Keychain (`keytar`) after an opt-in "Save password to Keychain?" toast
- Login screen pre-fills both fields on mount; prompt suppressed when the stored password already matches
- Explicit logout preserves saved credentials (like Linear/Slack); "Forget Saved Login" in Settings → Profile → Account clears both
- **Status:** Complete (v1.7.0, Story #66)

### Supabase Authentication
- Email/password and Google OAuth via Supabase Auth
- Session stored encrypted via Electron safeStorage
- Auto-login on launch if valid token exists
- Token rotation persisted: `TOKEN_REFRESHED` events write the rotated session back to safeStorage so refresh tokens stay valid indefinitely
- Single-flight mutex on `setSession` and `refresh` prevents concurrent rotation from tripping Supabase's 10s reuse-detection window
- Graceful offline fallback with recovery timer (30s poll, exponential backoff on session restore, auto-drains sync queue on recovery)
- Permanent-error detection: `refresh_token_not_found`, `session_not_found`, etc. stop the recovery loop and show a red "Session expired" banner
- **Status:** Complete (updated v1.5.2)

### Supabase Full Sync Engine
- Write-through sync hooks on all Zustand stores (tasks, labels, projects, settings, themes, saved views, project areas) push every local write to Supabase in background
- **Generic two-way reconcile** (`reconcileTable`): diffs all eight syncable tables, pushes local-only rows, pulls remote-only rows, applies last-writer-wins per row. Replaces eight bespoke per-table pull functions.
- **Soft-delete everywhere:** Deletes set `deleted_at`; reads filter tombstones; Realtime UPDATE events propagate soft-deletes cross-device. See [PurgeService](src/main/services/PurgeService.ts) for local retention rules.
- **Per-(user, scope, table) high-water mark** (`sync_meta` table): idle reconcile skips table scans when neither side has new data since the stored high-water mark. Project-scoped tables use `project_id` as scope.
- **Resurrect protection:** A locally tombstoned row stays tombstoned even when a newer remote update arrives — prevents zombie rows after Realtime gaps.
- Sync status indicator shows connection state (synced, syncing, offline, error)
- Offline detection with automatic queue-and-flush: changes made offline are queued and pushed when connectivity returns
- Full refresh and archived-project behavior: see [Recovery and diagnostics](HELP.md#recovery-and-diagnostics).
- Project metadata (name, color, icon, is_default, sidebar_order, area_id) syncs cross-device
- **Project templates sync**: templates created on one device propagate to all devices
- **project_labels junction table on Supabase**: label↔project associations sync as individual rows (add/remove propagates immediately, with LWW on tombstones)
- `syncProjectDown` and `discoverRemoteMemberships` skip gracefully when offline
- **Auto-reconnect Realtime channels** with exponential backoff on drop (sleep/wake, network switch)
- **Power-aware reconnect + give-up banner** (v1.7.0): `powerMonitor` suspend/resume IPC pauses reconnect timers during macOS sleep (no more Power Nap dark-wake noise); channel-specific backoff limits lead to an amber "Connection lost — Retry now" banner; anomaly detector ignores channel-error log lines. Retry schedules are defined in [PersonalSyncService](src/renderer/src/services/PersonalSyncService.ts) and [SyncService](src/renderer/src/services/SyncService.ts).
- **Cross-user label dedup & tombstone correctness** (v1.7.0): `project_labels` tombstones with name-aware removal across same-name labels owned by different members, `project_labels` Realtime subscription on shared channels, reconcile reads the junction table (not legacy JSON), FK-safe push ordering (`user_labels` before `project_labels`)
- **setAuth deduplication**: token refresh fans out only once regardless of open channel count
- In-app connection events and traffic summaries: see [Recovery and diagnostics](HELP.md#recovery-and-diagnostics).
- **Status:** Complete (updated v1.7.0)

### Supabase Usage Analytics
- Settings > Usage shows project-wide Supabase host disk I/O per volume (system `/` vs database `/data` rates and one-hour peaks) plus swap usage and paging, from the optional host metrics collector
- Summarizes the system volume's share of measured disk operations over the sampled hour and the swap rate at the system-volume peak
- "This Mac's Supabase requests": last-hour HTTP request table grouped by workload source (startup and recovery sync, workspace activity, sign-in and session, other app activity) and endpoint, with error counts and reported response sizes
- Reads only local data (the persistent diagnostics journal and collector samples) — no extra Supabase traffic; auto-refreshes every 30s
- Retained data and privacy limits: see [Persistent diagnostics](docs/security-optimization-2026-10-30.md#persistent-diagnostics). Optimization proposals built on these measurements: [Supabase I/O savings plan](docs/supabase-io-savings-plan.md)
- **Status:** Complete (v1.11.2)

---

## AI Integration (MCP Server)

- Standalone MCP server using stdio transport (`@modelcontextprotocol/sdk`)
- Connect any MCP-compatible AI client (Claude Desktop, etc.)
- Tools: create/update/delete/list tasks and subtasks, manage projects/labels/statuses/areas/saved views, search, My Day management, templates, reorder tasks
- Enable/disable in Settings > MCP; copy config to clipboard
- **Activity logging:** All 34 mutating MCP tools (create/update/delete for tasks, subtasks, projects, labels, statuses, areas, saved views, etc.) create activity log entries so AI-made changes appear in the activity timeline alongside user actions
- **Remote MCP server:** A Supabase Edge Function proxies MCP tool calls, enabling AI clients to manage tasks remotely without needing local access to the Electron app. Connects to the same Supabase backend for full read/write capability.
- **Status:** Complete (updated 2026-07-22, Story #113)

---

## Integrations

### iOS Shortcut Integration
- Create tasks from iOS Shortcuts (iPhone/iPad) using the ToDoozy API endpoint
- Setup instructions in Settings > Integrations > iOS Shortcut tab
- Inline copy-able API endpoint; no manual URL editing needed
- **Per-integration default project:** iOS Shortcut has its own default project setting so tasks land in the right place
- **Status:** Complete (updated 2026-04-08, Story #56)

### Telegram Bot
- Standalone bot (Node.js, runs separately from the Electron app) for managing tasks via Telegram
- Commands, project routing, and partial creation recovery: see [Telegram Bot](HELP.md#telegram-bot).
- Task list persists after completing a task — checkmark replaces the done item inline
- Bot commands registered with Telegram for autocomplete suggestion menu
- PID file lock prevents duplicate bot instances
- Respects `new_task_position` setting for task ordering
- **In-app configuration:** Settings > Integrations > Telegram Bot — connect Telegram ID, set default project, manage settings without editing config files
- **Per-integration default project:** Telegram Bot has its own default project setting independent of the global default
- Telegram ID removal also cleans up from Supabase; settings pulled from Supabase on tab open
- **Status:** Complete (updated 2026-04-08, Story #56)

### API Documentation
- Settings > Integrations > API Docs documents the ToDoozy HTTP API (Supabase Edge Function)
- "Copy for Claude" copies a ready-made integration guide; a link opens the full live OpenAPI specification
- Inline examples for the shared sync actions `project_changes` and `batch_update_tasks` (API 1.3.0+); the tab checks the live specification and reports whether both actions are available
- **Status:** Complete (v1.11.2)

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Cmd+1 | My Day |
| Cmd+2 | Archive |
| Cmd+3 | Templates |
| Cmd+K | Command palette |
| Cmd+L | Toggle list/kanban |
| Cmd+C | Copy selected task titles |
| Cmd+Shift+Space | Quick add (global) |
| Cmd+Shift+B | Toggle app window (global, configurable) |
| Escape | Close topmost overlay/panel/menu (via popup stack) |
| Enter/Space | Open detail panel for focused task |
| Tab | Cycle fields in detail panel (including date picker subfields) |
| Arrow Up/Down | Navigate tasks and subtasks |

---

### Global Escape Popup System
- Centralized popup stack manages Escape key dismissal order
- Topmost overlay (modal, menu, flyout, detail panel) always closes first
- `stopImmediatePropagation` prevents Escape from leaking through layers
- **Status:** Complete (2026-03-29)

### Date Picker Keyboard Navigation
- Tab cycles through date field, time field, and clear (X) button as subfields
- Clock toggle auto-sets time to +3 hours from now and focuses time input
- Clock icon hidden when a time value is already set
- **Status:** Complete (2026-03-29)

### Due Dates in Task Rows
- Due dates display inline on task rows
- Overdue tasks show red styling for past-due dates
- **Status:** Complete (2026-03-29)

### Subtask Keyboard Navigation
- Arrow keys navigate through subtask lists
- My Day auto-selects first task on view entry
- **Status:** Complete (2026-03-29)

---

## Internal / Infrastructure

### Database: node:sqlite Migration
- Replaced `better-sqlite3` native module with Node.js built-in `node:sqlite`
- Eliminates native compilation requirements and Electron rebuild issues
- 32 files changed across repositories, migrations, and IPC handlers
- **Status:** Complete (2026-03-28, commit aee3cc6)

---

## Distribution & Packaging

### macOS Build
- Production build via `npm run dist:mac` produces DMG + ZIP in `dist/`
- electron-builder configuration for macOS arm64
- Signing, notarization and bundled files follow [electron-builder.yml](electron-builder.yml). Release activation requires the [coordinated writer upgrade](scope.md#2026-10-26--archive-activation-requires-a-coordinated-writer-upgrade).
- **Status:** Complete (2026-03-31)

### Multi-User Data Isolation
- All data (tasks, projects, labels, statuses, settings) is scoped per authenticated user via `user_id` columns
- Multiple users can share the same database without data leakage
- Repositories filter all queries by the current authenticated user
- **Status:** Complete (2026-03-31)

### Email-Based DB Naming
- Database file named after the authenticated user's email (e.g., `todoozy-user@example.com.db`)
- In-memory database used before authentication to avoid creating stale `todoozy.db` files
- Separate auth session files for dev and production environments
- Robust DB name resolution: email-named DB always preferred over UUID-named fallback
- **Status:** Complete (2026-04-06/07)

---

## Auto-Update

### Auto-Update Mechanism
- Uses electron-updater with GitHub Releases as the update provider
- Checks for updates on app launch (background, non-blocking) and every 4 hours
- Manual check via Settings > Updates > "Check for Updates" button
- **Update available modal:** Shows current version, new version, and formatted release notes with Install & Restart / Not Now buttons
- **Update restart banner:** After an update finishes downloading, a persistent banner appears at the top of the main content area with the version and a Restart button — stays visible until the user restarts
- Download progress bar with percentage during update download
- Dismissed updates only re-prompt on next launch or manual check (not on periodic checks)
- Settings displays current app version from `app.getVersion()`
- macOS platform only
- **Status:** Complete (updated 2026-04-11)

---

## Known Issues / Status Notes

- Story #31 (Tab focus management): `passes: true`, `tested: false` — implementation complete, awaiting user verification
- Story #32 (iCloud attachments): `passes: true`, `tested: false` — implementation complete, awaiting user verification
- `new-features.md` lists several backlog items not yet implemented: configurable date locale, per-view statuses
