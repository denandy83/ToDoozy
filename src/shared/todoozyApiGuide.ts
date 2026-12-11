const projectId = '00000000-0000-4000-8000-000000000001'
const taskId = '00000000-0000-4000-8000-000000000002'
const labelId = '00000000-0000-4000-8000-000000000003'

export function todoozyApiGuide(origin: string): {
  baseUrl: string; specification: string; snapshot: string; batch: string; text: string
} {
  const baseUrl = new URL('/functions/v1/todoozy-api/v1', origin).href
  const specification = `${baseUrl}/openapi.json`
  const snapshot = JSON.stringify({ project_id: projectId, limit: 100 }, null, 2)
  const batch = JSON.stringify({
    project_id: projectId,
    updates: [{ task_id: taskId, expected_version: '00000000-0000-4000-8000-000000000004:12',
      due_date: '2026-12-15', add_label_ids: [labelId] }]
  }, null, 2)

  const text = [
    '# ToDoozy API instructions',
    '',
    `Base URL ${baseUrl}`,
    `Full OpenAPI specification ${specification}`,
    'The two actions below require API version 1.3.0 or later. Check the live specification for availability.',
    '',
    'Send a scoped integration token as the Authorization Bearer credential and send JSON with Content-Type application/json.',
    'Grant project_changes for reads and batch_update_tasks for writes on the projects the integration needs. Built-in apps can use a signed-in account session for these two actions.',
    'Store the integration token in the client’s credential settings. Use the existing Mac management key to issue a scoped token through POST /tokens.',
    'The examples below contain placeholder IDs. Use list_projects to obtain a project ID if the token allows that action.',
    '',
    '## POST /actions/project_changes',
    'Send a project ID and omit cursor for the first page of a snapshot.',
    '```json', snapshot, '```',
    'Read the response under data. When reset is true, replace the synced project mirror and preserve any pending local edits.',
    'Apply records before saving cursor. A deleted record removes the entity. Tasks include their assigned labels.',
    'While has_more is true, call again with the returned cursor. After the last page, save the cursor for the next sync.',
    'Keep one cursor per project. An expired cursor starts a new snapshot.',
    '',
    '## POST /actions/batch_update_tasks',
    'Send 1 to 50 distinct task patches for one project. Take expected_version from each task record returned by project_changes.',
    '```json', batch, '```',
    'Supported fields are title, description, priority, due_date, status_id, and reference_url. An empty due_date or reference_url clears it.',
    'Use add_label_ids and remove_label_ids to change assignments. Additions use active labels already available in the project.',
    'Read each result individually. updated and unchanged succeeded. On conflict, refresh the task and reconcile the edits before retrying.'
  ].join('\n')

  return { baseUrl, specification, snapshot, batch, text }
}
