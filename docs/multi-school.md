# Future-ready note

If we ever need multiple schools in one deployment, move `SCHOOL` from static config into a per-school data source (database, or environment-specific config). That would allow runtime selection by subdomain, path, or login context without changing the codebase. This project is still single-school and does not implement multi-tenant behavior.
