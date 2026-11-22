# WSM Pro Owned REST API Foundation

**Status:** Development foundation. Documentation and static contract tests added; no live deployment or integration tests are claimed.

## API entry points

- Health: `GET /api/health` (public)
- Configuration presence: `GET /api/config-status` (public; presence checks are not proof of successful provider calls)
- OpenAPI contract: `GET /api/openapi.json` (public documentation)
- Authenticated routes use a Supabase access token: `Authorization: Bearer <access_token>`

## Core record API

Supported table resources: `contacts`, `tasks`, `products`, `message_templates`, and `opportunities`.

Example list:

```http
GET /api/data/contacts?limit=100&search=Jane
Authorization: Bearer <SUPABASE_ACCESS_TOKEN>
```

Example create:

```http
POST /api/data/contacts
Authorization: Bearer <SUPABASE_ACCESS_TOKEN>
Content-Type: application/json

{
  "name": "Jane Example",
  "email": "jane@example.com",
  "currency": "NGN"
}
```

Updates use `PATCH /api/data/{table}/{id}`; deletion uses `DELETE /api/data/{table}/{id}`.

## Error format

Errors use a structured envelope:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message"
  }
}
```

Validation errors may include field details. API responses under `/api` are marked non-cacheable.

## Security model

- Signed-in users must present a valid Supabase access token.
- Database requests use the caller's JWT, preserving database Row-Level Security.
- Server-only secrets must never be returned to clients.
- Workspace-scoped data routes must remain scoped to the active workspace.
- API status flags report configuration presence only, not provider connectivity.
- Do not enable test mode in production.

## Compatibility and long-term ownership

The existing routes are retained to avoid breaking the application. Future endpoints should be introduced with an explicit versioning/compatibility policy rather than silently changing request or response contracts.

This API is owned source code, not a third-party API subscription. Its continued operation still depends on maintaining/deploying the backend and its hosting, database and authentication infrastructure. No 15-year hosting guarantee is implied.
