# Route map

Routes are declared in `src/routes/AppRoutes.jsx`. The route guards improve navigation but are not an authorization boundary; the API must enforce role, ownership, account status, review status, and visibility.

| Route                               | Access                | Purpose                                                      |
| ----------------------------------- | --------------------- | ------------------------------------------------------------ |
| `/`                                 | Public                | Landing page                                                 |
| `/login`                            | Guest                 | Login; active accounts are routed by role                    |
| `/forgot-password`                  | Public                | Request password recovery                                    |
| `/reset-password`                   | Public                | Set a password from a recovery token                         |
| `/register`                         | Feature-flagged       | Standard-user registration (`VITE_ENABLE_REGISTRATION=true`) |
| `/force-change-password`            | Authenticated         | Complete required password change                            |
| `/account-status`                   | Authenticated session | Explain suspended/inactive account state                     |
| `/admin`                            | Admin                 | Admin dashboard                                              |
| `/admin/users`                      | Admin                 | User management                                              |
| `/admin/reviews`                    | Admin                 | Review queue                                                 |
| `/admin/reviews/:id`                | Admin                 | Review details and decision                                  |
| `/admin/analytics`                  | Admin                 | API-derived aggregates                                       |
| `/admin/audit-log`                  | Admin                 | Filtered audit events and current-page CSV                   |
| `/admin/notifications`              | Admin                 | Notification center                                          |
| `/admin/settings`                   | Admin                 | Preferences and account data requests                        |
| `/app`                              | User                  | Portfolio workspace dashboard                                |
| `/app/preview`                      | User                  | Public-equivalent preview, submission and sharing            |
| `/app/profile`                      | User                  | Profile and privacy settings                                 |
| `/app/skills`                       | User                  | Skills management                                            |
| `/app/projects`                     | User                  | Project management                                           |
| `/app/projects/new`                 | User                  | Create a project                                             |
| `/app/projects/:id/edit`            | User                  | Edit a project                                               |
| `/app/social-links`                 | User                  | Social links                                                 |
| `/app/education`, `/app/experience` | User                  | Timeline entries                                             |
| `/app/integrations/github`          | User                  | GitHub integration                                           |
| `/app/documents`                    | User                  | Uploads and document access                                  |
| `/app/certificates`                 | User                  | Certificates                                                 |
| `/app/analytics`                    | User                  | Portfolio analytics                                          |
| `/app/notifications`                | User                  | Notification center                                          |
| `/app/settings`                     | User                  | Preferences, privacy, and data requests                      |
| `/u/:slug`                          | Public                | Approved, published, explicitly public portfolio             |
| `/explore`                          | Feature-flagged       | Public directory (`VITE_ENABLE_DIRECTORY=true`)              |
| `/403`, `/404`, unmatched routes    | Public/status         | Forbidden or not-found state                                 |
| `/__components`                     | Development only      | Component showcase                                           |

Unknown nested admin and user paths currently fall back to their respective dashboards. The `/home` alias redirects to `/`.
