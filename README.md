# UNO Together — online 2-player UNO

A responsive browser UNO game designed for two people to play online using a private room code. The site is static and can be hosted on GitHub Pages; Firebase Realtime Database provides live multiplayer sync.

## 1. Set up Firebase (required)

1. Open https://console.firebase.google.com/ and create a Firebase project.
2. Add a **Web App** to the project and copy its Firebase configuration.
3. In **Authentication → Sign-in method**, enable **Anonymous** sign-in.
4. In **Realtime Database**, create a database.
5. Open the database **Rules** tab and paste the contents of `database.rules.json`, then publish.
6. Open `app.js` and replace the placeholder values in `firebaseConfig` with your project's values. Make sure `databaseURL` is the exact URL shown in Firebase.

> The included rules are intentionally simple for a private casual game: any signed-in anonymous user can read and write room data. Do not use this setup for sensitive information or a public competitive game. A production version should validate moves on a trusted server and restrict room access.

## 2. Upload to GitHub

1. Create a new GitHub repository.
2. Upload `index.html`, `style.css`, `app.js`, and `database.rules.json` (you can also upload this README).
3. In the repository, go to **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
5. Wait for GitHub Pages to publish your site. Open the published URL on your phone.

## 3. Play together

1. Both players open the same published website.
2. Enter your names.
3. One player taps **Create a room** and shares the 5-character code.
4. The other player enters the code and taps **Join**.
5. Play turns by matching the color or number/symbol. Wild cards let you choose a color.

## Rules in this starter

- Each player starts with 7 cards.
- Match the top discard by color, number, or action symbol. Wild cards can be played at any time.
- Skip and Reverse both make the same player take another turn in a 2-player game.
- Draw Two and Wild Draw Four make the opponent draw, then the player who used the card plays again.
- First player to empty their hand wins.

This is a simple starter implementation, not an official licensed UNO product. It does not yet implement official challenge rules, penalty stacking, or a full anti-cheat system.
