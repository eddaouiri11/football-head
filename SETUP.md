# Hosting Head Football Arena on GitHub Pages

The project runs from `index.html` as a standalone page. Firebase SDK modules are loaded from Google's CDN; no build step is required.

## Firebase Console

1. In **Authentication → Sign-in method**, enable **Email/Password**. The game UI only requests a username and password; it internally uses `<normalized-username>@players.headfootball.local`.
2. In **Authentication → Settings → Authorized domains**, add the GitHub Pages hostname for this site.
3. In **Realtime Database → Rules**, replace the rules with the full contents of `database.rules.json` and publish.
4. Confirm the Realtime Database URL in `index.html` matches the project's database.

## GitHub Pages

Publish the repository's root folder with GitHub Pages. The game is served over HTTPS and needs no compilation.

## Controls and downloads

The game's **Settings → Custom Controls** editor saves button positions, size, and opacity on the current device. When signed in, that safe layout preference is also synced to the player's own profile.

The game now requires standalone app mode: opening `index.html` in a regular browser tab redirects to `download.html`. Install the PWA on Android/Windows, or use Safari's **Share → Add to Home Screen** flow on iPhone, then launch it from its home-screen/app icon. A website cannot force the browser to install itself; the platform install UI remains under browser control.

`download.html` provides the install flows and app preview for Android, Windows, and iPhone. `manifest.json`, the icons, and `sw.js` make the game installable as a PWA on HTTPS hosting (including GitHub Pages).

The pre-match screen offers a starting striker/substitute rotation and defensive, balanced, or attacking mentality. Sprint and power shots use stamina; halftime restores stamina. Career form, match ratings, and league/cup progress are stored locally; career fields sync to the signed-in player's own profile node.

`admin-dashboard.html` has a client-side code gate and uses the signed-in game's Firebase session. The code can be changed in the dashboard's local settings; that change applies only in that browser. Both the code gate and its hash are public client code, not server-secret security. Preload/cache buttons operate on the current device and can send a reload message to other open game tabs. The dashboard shows only data permitted to the signed-in user by the Realtime Database rules; it does not bypass those rules or provide privileged moderation actions.

## Important limitations

Because authentication and multiplayer are implemented entirely in browser code, players can modify their own client or game state. The database rules restrict access and validate the shape of writes, but cannot prove goals, collisions, match results, or statistics. Do not use client-written results for prizes or other trusted outcomes. A trusted server would be needed for authoritative competitive play.

Username registration reserves its normalized name with a Realtime Database transaction. The corresponding synthetic Firebase Authentication email also makes normalized usernames unique at account creation.
