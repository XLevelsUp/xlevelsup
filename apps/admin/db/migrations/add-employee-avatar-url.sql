-- Profile photos pulled from Slack (lib/erp/slack-avatars.ts).
--
-- Holds the Slack-hosted image URL for the employee's custom Slack photo.
-- NULL means no photo: the ERP and portal show initials instead.
-- Filled by the "Sync photos from Slack" button on /erp/employees or
-- `npm run sync-slack-avatars -w @xlu/admin`.
--
-- Internal only: lib/erp/team.ts (the public /team API) selects its columns
-- explicitly and does not include this one.

ALTER TABLE employees ADD COLUMN IF NOT EXISTS avatar_url text;

COMMENT ON COLUMN employees.avatar_url IS
  'Slack profile photo URL (custom photos only); NULL shows initials. Synced from Slack.';
