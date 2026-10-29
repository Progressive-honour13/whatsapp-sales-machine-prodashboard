# Dashboard refresh scope

This release updates only the WSM Pro overview UI and its styling. It uses the existing API-loaded collections (`contacts`, `tasks`, `opportunities`, `products`, `message_templates`) and does not introduce a new database table.

The pipeline visualization counts opportunity rows in the seven existing stages. The displayed estimated revenue value is the sum of open opportunity `estimated_value` fields, formatted using the workspace currency when available; it is explicitly not verified revenue. The activity panel uses record creation timestamps and is not an audit/activity log. A full audit log requires backend event recording and is outside this UI-only change.

Quick action “Open WhatsApp” opens the existing Integrations screen; it does not claim WhatsApp is configured or automatically send messages. The workspace identity pill is a display of the current membership, not a workspace-switching control.
