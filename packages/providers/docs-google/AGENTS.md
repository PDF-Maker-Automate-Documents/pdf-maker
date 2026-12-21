# @pdf-maker/docs-google

Copies a Google Doc as the template owner (OAuth refresh token) or as a Workspace user via domain-wide delegation, replaces `{{key}}` and `{key}` placeholders, exports PDF, then deletes the copy. Do not copy as a bare service account; that account has no Drive quota.
