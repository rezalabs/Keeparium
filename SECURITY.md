# Security policy

Keeparium is a static web application. It has no server, no account system, and no remote data store, so a deployment serves files and nothing else. The security surface is the app's own code: the backup importer, the service worker cache, the data the app writes to IndexedDB, and the build that produces those files.

## Supported versions

Only the latest release receives security fixes, and the deployed site at <https://rezalabs.github.io/Keeparium/> always runs it. Older releases and self-hosted copies are not patched. The version is shown at the bottom of **Settings**.

## Reporting a vulnerability

**Do not open a public issue.** Report it privately through GitHub's private vulnerability reporting:

<https://github.com/rezalabs/Keeparium/security/advisories/new>

The report stays private between you and the maintainer until an advisory is published.

Please include:

- the version shown at the bottom of **Settings**, and the commit if you built it yourself;
- the browser and operating system;
- what an attacker gains, and what has to happen first;
- the shortest sequence of steps that demonstrates it;
- whether installed as an app or opened in a tab;
- any console output, with personal data removed.

## What to expect

This is a spare-time project, so a first reply can take up to a week. You will get an assessment of the report, a fix plan or a reason the report is out of scope, and credit in the advisory if you want it. Please give the fix a reasonable window before publishing details.

## Out of scope

- Vulnerabilities in third-party packages. Report those upstream, or open a regular issue if Keeparium pins an affected version.
- Browser or operating system defects.
- Anything that requires a device the attacker already controls, or a backup file the owner chose to import while ignoring that its contents are untrusted.
- Findings from automated scanners with no demonstrated impact.

## Data the app holds

Entries live only in the browser's IndexedDB for the app's origin. The app sends no entry data over the network. A backup file is the owner's to keep, and importing one is an explicit action, which is why every imported field is validated before it is stored.
