# Google Docs integration setup

This guide explains how to configure Google Docs templates for a self-hosted PDF Maker instance.

There are two supported authentication methods:

1. **Standard Google OAuth (recommended).** Each user connects their own Google account. Generated document copies are stored in that user's Google Drive and consume that user's Drive quota.
2. **Google Workspace domain-wide delegation (optional).** A Workspace administrator configures the integration centrally. The application creates documents in the Drive of a specified Workspace user without requiring each user to connect their Google account.

HTML templates do not need this setup. Preview and PDF generation for HTML still need ConvertAPI as described in the [README](../README.md).

## How the integration works

PDF Maker copies a Google Doc as the acting Drive user, replaces `{{placeholders}}` and `{placeholders}`, exports a PDF, then deletes the copy. The temporary copy uses that account's Drive quota. A bare service account cannot own those copies.

If a user has connected Google, PDF Maker uses that OAuth token even when domain-wide delegation is also configured. Delegation is the fallback when the user has no stored refresh token.

Google Drive Picker needs a user OAuth connection, `GOOGLE_API_KEY`, and the Google Picker API. Domain-wide delegation alone cannot open Picker; paste a Google Doc URL or ID instead.

The runtime requests these scopes:

```text
openid
email
profile
https://www.googleapis.com/auth/documents
https://www.googleapis.com/auth/drive.file
```

`drive.file` grants access to files the user creates or opens with this app, including files chosen in Picker. It does not grant access to every file in Drive.

## 1. Standard Google OAuth setup

This is the recommended setup for most deployments, including publicly accessible and self-hosted instances.

### Step 1: Create a Google Cloud project

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing project.
3. Navigate to **APIs & Services → Library**.
4. Enable the following APIs:
   - [Google Docs API](https://console.cloud.google.com/apis/library/docs.googleapis.com)
   - [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com)
   - [Google Picker API](https://console.cloud.google.com/apis/library/picker.googleapis.com)

### Step 2: Configure the OAuth consent screen

1. Navigate to **Google Auth Platform → Branding** (or the OAuth consent screen configuration).
2. Configure your application name, support email, developer contact information, and other required details.
3. Select the appropriate user type:
   - **External:** For applications used by Google accounts outside your Workspace organization.
   - **Internal:** Only for users within your Google Workspace organization.
4. If the consent screen lets you add scopes manually, include the scopes listed above. PDF Maker also requests them during the Connect Google flow.
5. Save the configuration.

**Add test users**

If your application is configured as External and its publishing status is **Testing**, you must explicitly add the Google accounts that should be allowed to connect.

1. Navigate to **Google Auth Platform → Audience**.
2. Find the **Test users** section.
3. Click **Add users**.
4. Add the email addresses of the Google accounts that will use the integration.
5. Save your changes.

While the application remains in Testing mode, only the configured test users can authorize the application. Other users will not be able to connect their Google accounts.

To allow unrestricted access to external users, publish the application and complete Google's verification requirements for the requested OAuth scopes, where applicable.

For a publicly distributed application, review Google's [OAuth app verification requirements](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification).

### Step 3: Create OAuth credentials

1. Navigate to **Google Auth Platform → Clients**.
2. Click **Create Client**.
3. Select **Web application** as the application type.
4. Enter a name for your OAuth client.
5. Add the authorized redirect URI. It must exactly match the callback URL the API uses:

   **Local development** (default `PUBLIC_BASE_URL=http://localhost:4000`):

   ```text
   http://localhost:4000/v1/google/callback
   ```

   **Production:**

   ```text
   ${PUBLIC_BASE_URL}/v1/google/callback
   ```

   If you set `GOOGLE_REDIRECT_URI`, register that exact value instead.

6. Add the authorized JavaScript origin `${WEB_ORIGIN}`:

   **Local development:**

   ```text
   http://localhost:5173
   ```

   **Production:** the dashboard origin, for example `https://pdf.example.com`.

7. Save the client.
8. Copy the generated **Client ID** and **Client Secret**.

### Step 4: Generate a Google API key

The Google Picker API requires a browser API key.

1. Navigate to **APIs & Services → Credentials**.
2. Click **Create Credentials → API Key**.
3. Copy the generated API key.
4. Restrict the key to the Google Picker API.
5. Add website/referrer restrictions for the dashboard origins that load Picker, for example `http://localhost:5173/*` in development and your production dashboard origin in production.

Users can still paste a Google Doc URL if Picker is unavailable. Creating and generating Google Docs templates still requires Docs and Drive access.

### Step 5: Configure environment variables

Add the following to `.env`:

```env
DOCS_DRIVER=google
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_API_KEY=your_google_picker_api_key
```

Optional:

```env
# Override the default callback URL built from PUBLIC_BASE_URL
# GOOGLE_REDIRECT_URI=http://localhost:4000/v1/google/callback

# Encrypt stored refresh tokens. Defaults to JWT_SECRET.
# GOOGLE_TOKEN_SECRET=
```

Restart the API after updating the environment variables.

### Step 6: Connect your Google account

1. Sign in to the dashboard.
2. Navigate to **Settings**.
3. Find the Google integration.
4. Click **Connect Google**.
5. Sign in using a Google account that has been added as a test user (if the application is still in Testing mode).
6. Review and grant the requested permissions.

Once connected, PDF Maker creates template Docs in a `PDF Maker/Templates` folder in that Drive. Temporary generation copies also land in that Drive and use that account's quota.

## 2. Optional: Google Workspace domain-wide delegation

This setup is intended for organizations that use Google Workspace and want to centrally manage Google Drive access through a service account.

Unlike standard OAuth, users do not need to individually connect their Google accounts. The application uses a service account with domain-wide delegation to impersonate a specified Workspace user.

**Prerequisites:**

- An active Google Workspace organization.
- Administrator access to the Google Workspace Admin Console.
- Permission to configure domain-wide delegation.
- A Google Cloud project with the Docs and Drive APIs enabled, as in the OAuth setup.

OAuth client credentials and a Picker API key are still required if you want users to connect their own Google accounts or use Drive Picker.

### Step 1: Create a service account

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Select the project used for your Google integration.
3. Navigate to **IAM & Admin → Service Accounts**.
4. Create a new service account.
5. Enable **Google Workspace Domain-Wide Delegation** for the service account.
6. Save the service account configuration.
7. Copy the service account's **Client ID**.
8. Create and download a JSON key for the service account.

Keep the downloaded JSON key secure. Do not commit it to your repository or expose it publicly.

A service account without impersonation cannot own Drive copies. Do not share Docs with a bare service account and expect the copy path to work.

### Step 2: Authorize domain-wide delegation

1. Sign in to the [Google Workspace Admin Console](https://admin.google.com/) using a super administrator account.
2. Navigate to **Security → Access and data control → API controls**.
3. Open **Manage Domain-Wide Delegation**.
4. Click **Add new**.
5. Enter the service account's Client ID.
6. Add the same OAuth scopes the runtime requests:

   ```text
   openid
   email
   profile
   https://www.googleapis.com/auth/documents
   https://www.googleapis.com/auth/drive.file
   ```

7. Save the configuration.

Use `drive.file`, not the unrestricted `https://www.googleapis.com/auth/drive` scope.

### Step 3: Configure environment variables

Add the following:

```env
GOOGLE_SERVICE_ACCOUNT_FILE=/path/to/service-account.json
GOOGLE_IMPERSONATE_USER=workspace-user@yourdomain.com
```

`GOOGLE_SERVICE_ACCOUNT_FILE` must point to the downloaded JSON file and be readable by the API process.

`GOOGLE_IMPERSONATE_USER` is the email address of the Workspace user whose Drive stores templates and generated copies. That user must belong to the Workspace domain.

Inside Docker, mount the JSON into the API container. See [Self-hosting](self-hosting.md#mount-the-google-service-account-file).

### Step 4: Verify the integration

Restart the application and verify that document generation works.

With domain-wide delegation enabled and no user OAuth connection:

- Users do not need to connect their individual Google accounts.
- The application authenticates using the configured service account.
- Template Docs and temporary copies are created in the Drive of the impersonated Workspace user.
- All generated copies use that user's Drive storage.
- Drive Picker is unavailable. Paste a Google Doc URL or ID when attaching a template.

If a dashboard user later connects their own Google account, that user's OAuth token takes precedence for their requests.

## 3. Security considerations

- Never commit Google OAuth secrets or service account JSON files to source control.
- Keep API keys restricted to the APIs and websites that require them.
- Request only the OAuth scopes the application needs. PDF Maker uses `drive.file`, not full Drive access.
- Use HTTPS for production OAuth redirect URLs.
- Keep service account credentials accessible only to the application runtime.
- Prefer a dedicated `GOOGLE_TOKEN_SECRET` in production instead of reusing `JWT_SECRET` to encrypt refresh tokens.
- Regularly review OAuth access and service account permissions.
- For HTML-only hosting, set `DOCS_DRIVER=none`. Production refuses to start when `DOCS_DRIVER=google` and neither OAuth nor domain-wide delegation is configured.

## 4. Troubleshooting

| Issue | Possible cause |
| --- | --- |
| Access blocked / App not verified | The Google account is not listed as a test user, or the application requires OAuth verification. |
| Redirect URI mismatch | The OAuth client's authorized redirect URI does not match `GOOGLE_REDIRECT_URI`, or `${PUBLIC_BASE_URL}/v1/google/callback` when that override is unset. |
| Google Picker not loading | The API key is invalid, restricted incorrectly, the Google Picker API is not enabled, or the dashboard origin is missing from JavaScript origins / referrer restrictions. |
| Picker asks you to paste a URL | `GOOGLE_API_KEY` is unset, or the instance is using domain-wide delegation without a user Google connection. |
| Insufficient permissions | Required Docs, Drive, or Picker APIs are not enabled, or the `documents` / `drive.file` scopes have not been granted. |
| Domain-wide delegation failure | The service account Client ID or OAuth scopes are incorrectly configured in Workspace Admin Console. Authorize the exact scopes above, including `drive.file`. |
| Impersonation failure | `GOOGLE_IMPERSONATE_USER` does not belong to the Workspace domain, or delegation is not authorized. |
| Service account file not readable | `GOOGLE_SERVICE_ACCOUNT_FILE` is missing, or the JSON is not mounted into the API container. |
| Google did not return a refresh token | Disconnect Google, reconnect, and grant consent again. PDF Maker requests offline access with a consent prompt. |

For additional help, refer to the [Google Docs API documentation](https://developers.google.com/workspace/docs/api), [Google Drive API documentation](https://developers.google.com/workspace/drive/api/guides/about-sdk), and [Google Workspace domain-wide delegation documentation](https://developers.google.com/identity/protocols/oauth2/service-account#delegatingauthority).
