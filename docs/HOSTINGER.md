# Hostinger deployment

## Repository status

The math quiz plan is implemented on master: presets, custom quizzes, all three attempt modes, results, persistence, and Learning Hub links. FamTalk adds grocery categories and corrects native PDO delete parameters. Its database migration and real Android/Expo delivery still need verification on the hosting/mobile environment.

## React build settings

- Repository: thomasstarks4/coding-with-tom
- Source branch: master
- Root: repository root
- Node: 22
- Install: npm ci
- Build: npm run build
- Output: dist

The build excludes private config.local.php files and store runtime data. Keep credentials on the server. The Progress Tracker backend is server-managed and not in this repository; preserve /progress-tracker/api during deployment. The store is disabled and excluded from releases.

GitHub Actions tests the portfolio and Goal Tracker, checks the PHP endpoints, and verifies the production build on `master` and on pull requests. Its `hostinger-site` artifact includes the compiled site and Apache `.htaccess` files. The Android workflow produces a separate debug APK for testing.

## PHP/shared hosting: Advanced > Git

After a successful push to `master`, the `Publish Hostinger branch` job publishes the contents of the verified artifact at the root of the `hostinger` branch. A manual run on `master` follows the same process. Pull requests run verification only. Each changed build adds a commit to the release history. An identical build reuses the existing commit.

Before connecting or switching the live site, back up `public_html` and the database. Preserve `famtalk/api/config.local.php`, the server-managed `progress-tracker/api/`, and any existing store data and configuration. Confirm the FamTalk migration below has been applied before deploying its API.

In Hostinger hPanel, open **Websites → codingwithtom.com → Advanced → Git** and check the active repository, branch, and deployment directory. For this workflow, use `thomasstarks4/coding-with-tom`, branch `hostinger`, and the site's `public_html` document root. The branch contains the built files, so Hostinger can serve them directly. Use **Deploy** for the first release. To deploy future pushes automatically, configure auto-deployment in hPanel and verify it with a later push.

A green GitHub run confirms that the release branch is ready. Check the deployment history in hPanel and verify the public endpoints below to confirm the live release.

## Node.js / React integration

Use the React build settings above. PHP endpoints need a PHP-capable hosting environment; do not assume a Node runtime will execute them. Verify /famtalk/api/auth.php?action=me and the Progress Tracker API before switching an existing PHP-backed site to this hosting mode.

## FamTalk release prerequisite

On an existing database, run public/famtalk/api/migrations/2026-07-18_ft_list_items_category.sql once BEFORE deploying the new API. Confirm category does not already exist before running it. Fresh installs use schema.sql. Do not reimport the full schema over an existing database.

Keep famtalk/api/config.local.php on the server (or configure the supported environment variables). For Expo push tokens and Android setup see public/famtalk/api/DEPLOY.md. No production database migration is run by CI.

## Verify after deployment

- Homepage, /projects, /math/quiz and a refreshed deep link render.
- Open `/goal-tracker/` from Projects, add a test goal, and refresh the page to check that it persists.
- Math quiz preset and custom quizzes work in each attempt mode; improved scores persist.
- /famtalk/api/auth.php?action=me returns JSON 401 without a token.
- Existing Progress Tracker login and project requests still work.
- Test FamTalk category create/update/pull/delete with an authorized test account, then phone notification delivery.

References: https://www.hostinger.com/support/1583302-how-to-deploy-a-git-repository-in-hostinger/ and https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/
